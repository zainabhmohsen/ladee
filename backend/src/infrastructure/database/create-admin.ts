/**
 * Creates (or resets the password of) a dashboard account. There is no sign-up page on
 * purpose: only someone with access to the database can add an account.
 *
 *   npm run admin:create -- someone@ladee.org "Their name"
 *
 * The password is asked for and never echoed. For scripts, ADMIN_PASSWORD can carry it instead.
 */
import { randomUUID } from 'node:crypto';
import { stdin, stdout } from 'node:process';
import { PrismaClient } from '@prisma/client';
import { hash } from 'argon2';
import { ARGON2_OPTIONS } from '../security/argon2-password-hasher';

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    stdout.write(question);
    let value = '';
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.off('data', onData);
          stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') process.exit(130);
        if (ch === '\u007f') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const [emailArg, nameArg] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Usage: npm run admin:create -- <email> [name]');
  let password = process.env.ADMIN_PASSWORD ?? '';
  if (!password) {
    password = await askHidden('Password (at least 10 characters): ');
    if ((await askHidden('Same password again: ')) !== password) throw new Error('The two passwords are different');
  }
  if (password.length < 10) throw new Error('Password must be at least 10 characters');

  const prisma = new PrismaClient();
  try {
    const passwordHash = await hash(password, ARGON2_OPTIONS);
    const name = (nameArg ?? email.split('@')[0] ?? 'Admin').slice(0, 80);
    const admin = await prisma.admin.upsert({
      where: { email },
      create: { id: randomUUID(), email, name, passwordHash, createdAt: new Date() },
      update: { passwordHash, ...(nameArg ? { name } : {}) },
    });
    console.log(`Saved dashboard account for ${admin.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
