const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.wgbv3s7.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

let volsCollection;
let volunteerRequestCollection;

async function run() {
  try {
    await client.connect();
    const db = client.db("myeleventhassignment");

    volsCollection = db.collection("volunteers");
    volunteerRequestCollection = db.collection("volunteerRequests");

    console.log("MongoDB connected.");

   
    app.get("/vols", async (req, res) => {
      const result = await volsCollection.find().toArray();
      res.send(result);
    });

    app.get("/volsNeedPost", async (req, res) => {
      const result = await volsCollection
        .find()
        .sort({ deadline: 1 })
        .limit(6)
        .toArray();
      res.send(result);
    });

    app.get("/vols/:id", async (req, res) => {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        return res.status(400).send({ success: false, message: "Invalid ID format" });
      }
      const result = await volsCollection.findOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    app.post("/addVols", async (req, res) => {
      const newAdd = req.body;
      const result = await volsCollection.insertOne(newAdd);
      res.send(result);
    });


    app.post("/volunteerRequest", async (req, res) => {
  const request = req.body;

  try {
    const insertResult = await volunteerRequestCollection.insertOne(request);

    const postId = request.postId;
    const updateResult = await volsCollection.updateOne(
      { _id: new ObjectId(postId) },
      { $inc: { volunteers_needed: -1 } }
    );

    res.send({
      success: true,
      insertedId: insertResult.insertedId,
      message: "Volunteer request submitted and post updated",
      updateResult
    });
  } catch (error) {
    console.error("Volunteer Request Error:", error);
    res.status(500).send({ success: false, message: "Something went wrong" });
  }
});

    
app.get("/searchVols", async (req, res) => {
  const search = req.query.title;

  try {
    const result = await volsCollection
      .find({ title: { $regex: search, $options: "i" } }) 
      .toArray();

    res.send(result);
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).send({ success: false, message: "Search failed" });
  }
});

app.get("/myVols", async (req, res) => {
  const email = req.query.email;

  if (!email) {
    return res.status(400).send({ success: false, message: "Email is required" });
  }

  try {
    const result = await volsCollection.find({ organizer_email: email }).toArray();
    res.send(result);
  } catch (error) {
    console.error("Fetch error:", error);
    res.status(500).send({ success: false, message: "Server error" });
  }
});

app.delete("/myVols/:id", async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) }
  const result = await volsCollection.deleteOne(query);
  res.send(result)
})


app.get("/myVolunteerRequests", async (req, res) => {
  const email = req.query.email;

  if (!email) {
    return res.status(400).send({
      success: false,
      message: "Email is required",
    });
  }

  try {
    const result = await volunteerRequestCollection
      .find({ volunteer_email: email })
      .toArray();

    res.send({
      success: true,
      count: result.length,
      data: result,
    });
  } catch (error) {
    console.error("Fetch error:", error);
    res.status(500).send({
      success: false,
      message: "Server error while fetching volunteer requests",
    });
  }
});


app.delete("/myVolunteerRequests/:id", async (req, res) => {
  const id = req.params.id;
  const query = { _id: id }
  const result = await volunteerRequestCollection.deleteOne(query);
  res.send(result);
})

app.put("/vols/:id", async (req, res) => {
  const id = req.params.id;
  const filter = { _id: new ObjectId(id) }
  const options = { upsert: true };
  const updatedPost = req.body;
  const updatedDoc = {
    $set: updatedPost
  }

  const result = await volsCollection.updateOne(filter, updatedDoc, options);

  res.send(result);
})

app.get("/hasRequested", async (req, res) => {
  const { email, postId } = req.query;

  if (!email || !postId) {
    return res.status(400).send({ success: false, message: "Missing email or postId" });
  }

  try {
    const exists = await volunteerRequestCollection.findOne({
      volunteer_email: email,
      postId: postId,
    });

    res.send({ success: true, hasRequested: !!exists });
  } catch (err) {
    console.error("Check request error:", err);
    res.status(500).send({ success: false, message: "Server error" });
  }
});



  } catch (err) {
    console.error("DB connection error:", err);
  }
}

run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('My Eleventh Assignment Server is Running!');
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
