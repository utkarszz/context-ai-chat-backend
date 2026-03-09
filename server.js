require("dotenv").config()

const express = require("express")

const cors = require("cors")

const chatRoutes = require("./routes/chatRoutes")

const app = express()

app.use(cors())

app.use(express.json())

// Mount chat route
app.use("/api", chatRoutes)

const PORT = 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})