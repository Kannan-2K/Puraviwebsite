import { execSync } from 'node:child_process';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

const args = process.argv.slice(2).join(' ');
execSync(`npx prisma ${args}`, { stdio: 'inherit', env: process.env });
