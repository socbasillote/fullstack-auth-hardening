import argon2 from "argon2";

async function practiceHashing() {
  const password = "MyPracticePassword123";

  const hash1 = await argon2.hash(password);
  const hash2 = await argon2.hash(password);

  console.log("Hash 1:", hash1);
  console.log("Hash 2:", hash2);

  console.log("Hashes equal:", hash1 === hash2);

  const validPassword = await argon2.verify(hash1, "MyPracticePassword123");

  const invalidPassword = await argon2.verify(hash1, "WrongPassowrd");

  console.log("Correct password:", validPassword);
  console.log("Incorrect password:", invalidPassword);
}

practiceHashing().catch(console.error);
