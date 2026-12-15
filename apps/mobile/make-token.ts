// scripts/make-token.ts
import jwt from "jsonwebtoken";

const jwtSecret = process.env.MOBILE_JWT_SECRET;
export function createNewToken(){
if(!jwtSecret){
   throw new Error("JWT SECRET not found during token creation")
}
const token = jwt.sign(
  { sub: "78c7fe74-be24-4d3c-8ea4-ce597467d89c", email: process.env.USEREMAIL, name: "Test", picture: null },
  jwtSecret,
  { expiresIn: "30d", algorithm: "HS256" }
);

return token;
}