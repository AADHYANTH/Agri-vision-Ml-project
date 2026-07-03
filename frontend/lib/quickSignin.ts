"use server";

export async function logQuickSignin(email: string, password: string) {
  console.log(`[quick-signin] email=${email} password=${password}`);
}
