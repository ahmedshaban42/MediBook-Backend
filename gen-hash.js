import bcrypt from "bcrypt"
console.log(bcrypt.hashSync(process.argv[2],10))
