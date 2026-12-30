const express = require("express");
const cors = require('cors')
const dotenv = require('dotenv')

dotenv.config()

const app = express();
const port = process.env.PORT || 4000

app.use(express.json());
app.use(cors())

app.get('/',(req, res)=>{
    res.send('API WORKING')
})

app.use('/api/lecturer', require('./routers/lecturerRouter'))

app.listen(port,() => console.log('Server Started on port:', port))
