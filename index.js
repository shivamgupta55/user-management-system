const { faker } = require('@faker-js/faker');
const mysql = require('mysql2');
const express = require(`express`);
const app = express();
const path = require(`path`);
 app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
const methodOverride = require("method-override");

// Middleware
app.use(express.urlencoded({ extended: true })); // parse form data
app.use(methodOverride("_method"));

// Create a connection
const connection = mysql.createConnection({
  host: 'localhost',      // or your DB host
  user: 'root',           // your DB username
  password: 'master123', // your DB password
  database: 'delta_app'  // your DB name
});

let port = 5500;

app.listen(port,()=>{
  console.log("server is running",port);
})

app.get("/",(req,res)=>{
  let q = `select count(*) from user`;
  try{
connection.query(q,(err,result)=>{
  if(err) throw err;
    let count = result[0]["count(*)"];
    res.render("home.ejs",{count});
})
} catch(err){
    console.log(err);
}
})

app.get("/users",(req,res)=>{
  let q = `select * from user ORDER BY created_date DESC`;
    try{
connection.query(q,(err,result)=>{
    res.render("user.ejs",{result});
})
} catch(err){
    console.log(err);
    res.send(err);
}
})

app.get("/users/:id/edit",(req,res)=>{
  let {id} = req.params;
let q = `select * from user where userid = ?`;
    try{
connection.query(q,[id],(err,result)=>{
  let user = result[0];
  // Format date for input field
  if(user.created_date) {
    user.formatted_date = new Date(user.created_date).toISOString().split('T')[0];
  }
    res.render("edit.ejs",{user});
})
} catch(err){
    console.log(err);
    res.send(err);
}
})

app.patch("/users/:id",(req,res)=>{
let {id} = req.params;
let {password:newpassword , username:newusername, created_date, useCustomDate} = req.body;
let q = `select * from user where userid = ?`;

    try{
connection.query(q,[id],(err,result)=>{
  let user = result[0];
  console.log(user);
 if(user.password != newpassword){
  res.send("<h1>wrong password</h1>");
 } else {
  let q2, values;
  
  // Check if custom date should be updated
  if(useCustomDate && created_date) {
    q2 = `update user set username = ?, created_date = ? where userid = ?`;
    values = [newusername, created_date, id];
  } else {
    q2 = `update user set username = ? where userid = ?`;
    values = [newusername, id];
  }
  
  connection.query(q2, values, (err,result) => {
    if (err) throw err;
    res.redirect("/users");
  })
 }
})
} catch(err){
    console.log(err);
    res.send(err);
}
})

// add a new user in database 
app.get("/users/new",(req,res)=>{
  res.render("add.ejs");
})

app.post("/users", (req, res) => {
  let { password, email, username, created_date, useCustomDate } = req.body;
  
  let q, values;
  
  // Check if custom date is provided and checkbox is checked
  if (useCustomDate && created_date) {
    // Use custom date
    q = `INSERT INTO user (username, email, password, created_date) VALUES (?, ?, ?, ?)`;
    values = [username, email, password, created_date];
  } else {
    // Use current timestamp - let database handle default
    q = `INSERT INTO user (username, email, password) VALUES (?, ?, ?)`;
    values = [username, email, password];
  }

  connection.query(q, values, (err, result) => {
    if (err) {
      console.error("Error inserting user:", err);
      return res.status(500).send("Error inserting user into the database.");
    }

    console.log("User added:", result);
    res.redirect("/users"); // redirect to the user list after successful insert
  });
});

app.delete("/users/:id",(req,res)=>{
  let {id} = req.params;
  let {password:newpassword} = req.body;
  let q =  `select * from user where userid = ?`;
  try{
  connection.query(q,[id],(err,result)=>{
    let user = result[0];
    if(user.password != newpassword){
      res.send("wrong password");
    } else{
      let q2 = `delete from user where userid = ?`;
      connection.query(q2,[id],(err,result)=>{
        if(err) throw err;
        console.log(result);
        res.redirect("/users");
      });
    }
  })
  } catch(err){
    console.log(err);
  }
})