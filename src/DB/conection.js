
import { Sequelize } from "sequelize";


// hostedDB

export const sequelizeconfig = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASS,
{
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    dialect: "mysql",
    logging: false,
    dialectOptions: {
      ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    },
  }
  
);
export const connection = async () => {
  try {
    await sequelizeconfig.authenticate();
    await sequelizeconfig.sync();
    console.info('Database connection and sync succeeded')
  } catch (error) {
    console.error('Database connection or sync failed')
    throw error
  }
}











//localhost DB

// export const sequelizeconfig=new Sequelize('hospital1','root','',{
//     host:'localhost',
//     dialect:'mysql',
//     // logging:(mes)=>console.log('query is',mes)
// })


// export const connection=async()=>{
//     try{
//         await sequelizeconfig.sync({alter:true,force:false});
//         console.log('doooooooone')
//     }catch(error){
//         console.log('big errrror',error)
//     }
    

// }
