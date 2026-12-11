import { promisify } from "node:util";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { neon } from "@neondatabase/serverless";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

function ask(question, defaultValue = "") {
  const rl = readline.createInterface({ input, output });
  return rl.question(defaultValue ? `${question} [${defaultValue}]: ` : `${question}: `).then((answer) => {
    rl.close();
    return answer.trim() || defaultValue;
  });
}

function hidden(question) {
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("관리자 생성은 터미널 대화형 환경에서 실행해야 합니다.");
  }
  return new Promise((resolve, reject) => {
    output.write(`${question}: `);
    let value = "";
    const onData = (chunk) => {
      const char = chunk.toString();
      if (char === "\u0003") {
        input.setRawMode(false);
        input.pause();
        reject(new Error("취소되었습니다."));
        return;
      }
      if (char === "\r" || char === "\n") {
        input.setRawMode(false);
        input.pause();
        input.removeListener("data", onData);
        output.write("\n");
        resolve(value);
      } else if (char === "\u007f") {
        value = value.slice(0, -1);
      } else if (char >= " " && char !== "\u007f") {
        value += char;
      }
    };
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt:${salt}:${Buffer.from(derivedKey).toString("hex")}`;
}

const email = (await ask("관리자 이메일")).toLowerCase();
const password = await hidden("관리자 비밀번호");
const confirmation = await hidden("비밀번호 확인");
if (!email || !email.includes("@")) throw new Error("올바른 이메일을 입력해주세요.");
if (password.length < 8 || password.length > 72) throw new Error("비밀번호는 8~72자여야 합니다.");
if (password !== confirmation) throw new Error("비밀번호가 일치하지 않습니다.");

const name = await ask("관리자 이름", "극단 우아 운영자");
const phone = await ask("관리자 연락처", "운영 연락처 미입력");
const organizationName = "프로젝트 극단 우아";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL이 설정되지 않았습니다.");

const sql = neon(process.env.DATABASE_URL);
const passwordHash = await hashPassword(password);
const rows = await sql`
  INSERT INTO organizers(email,password_hash,name,phone,organization_name)
  VALUES(${email},${passwordHash},${name},${phone},${organizationName})
  ON CONFLICT(email) DO NOTHING
  RETURNING id
`;
if (!rows.length) throw new Error("이미 등록된 이메일입니다. 기존 계정을 사용하세요.");
console.log("초기 관리자 계정을 생성했습니다. 비밀번호는 저장하거나 출력하지 않았습니다.");
