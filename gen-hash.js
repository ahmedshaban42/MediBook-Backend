import bcrypt from "bcrypt"
console.log(bcrypt.hashSync(process.argv[2],10))

//to generate hash password admin use it in the terminal ==>  node gen-hash.js "newpassword"
