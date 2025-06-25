const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors({
  origin: ['http://localhost:5173', 'https://my-eleventh-assignment-4302c.web.app'],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

const logger = (req, res, next) => {
  console.log("logger")
  next();
}

const verifyToken = (req, res, next) => {
  const token = req?.cookies?.token;
  console.log("cookie", token)

  if(!token) {
    return res.status(401).send({message: 'unauthorized access'})
  }

  jwt.verify(token, process.env.JWT_ACCESS_SECRET, (err, decoded) => {
    if(err) {
      return res.status(401).send({message: 'unauthorized access'})
    }
    req.decoded = decoded;
    next();
  })
}

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.wgbv3s7.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let volsCollection;
let volunteerRequestCollection;

async function run() {
  try {
    // await client.connect();
    const db = client.db('myeleventhassignment');
    volsCollection = db.collection('volunteers');
    volunteerRequestCollection = db.collection('volunteerRequests');

    console.log('MongoDB connected.');

    app.post("/jwt", async (req, res) => {
      const userData = req.body;
      const token = jwt.sign(userData, process.env.JWT_ACCESS_SECRET, {expiresIn: "30d"}) 

      res.cookie('token', token, {
        httpOnly: true,
                secure: process.env.NODE_ENV === 'production', 
                sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      })

      res.send({success: true})
    })

    app.get('/vols', async (req, res) => {
      const result = await volsCollection.find().toArray();
      res.send(result);
    });

    app.get('/volsNeedPost', async (req, res) => {
      const result = await volsCollection.find().sort({ deadline: 1 }).limit(6).toArray();
      res.send(result);
    });

    app.get('/vols/:id', logger, verifyToken, async (req, res) => {
      const id = req.params.id;
      const email = req.query.email;

      if (!ObjectId.isValid(id)) return res.status(400).send({ success: false, message: 'Invalid ID format' });
      const result = await volsCollection.findOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    app.post('/addVols', logger, verifyToken, async (req, res) => {
      const newAdd = req.body;
      const email = req.decoded.email;

       if(email !== newAdd.organizer_email) {
        return res.status(403).send({message: 'forbiden access'})
      }

      const result = await volsCollection.insertOne(newAdd);
      res.send(result);
    });

    app.post('/volunteerRequests', logger, verifyToken, async (req, res) => {
      const request = req.body;
      const email = req.decoded.email;

      if(email !== request.volunteer_email) {
        return res.status(403).send({message: 'forbiden access'})
      }

      try {
        const result = await volunteerRequestCollection.insertOne(request);
        res.send({ success: true, result });
      } catch (err) {
        console.error('Insert Error:', err);
        res.status(500).send({ success: false, message: 'Failed to insert request' });
      }
    });

    app.get('/myVolunteerRequests', logger, verifyToken, async (req, res) => {
      const email = req.query.email;
      
      if(email !== req.decoded.email) {
        return res.status(403).send({message: 'forbiden access'})
      }

      if (!email) return res.status(400).send({ success: false, message: 'Email is required' });

      try {
        const result = await volunteerRequestCollection.find({ volunteer_email: email }).toArray();
        res.send({ success: true, count: result.length, data: result });
      } catch (error) {
        console.error('Fetch error:', error);
        res.status(500).send({ success: false, message: 'Server error' });
      }
    });

    app.delete('/myVolunteerRequests/:id', logger, verifyToken, async (req, res) => {
      const id = req.params.id;
      const email = req.decoded.email;

      const query = { _id: new ObjectId(id) };
      const result = await volunteerRequestCollection.deleteOne(query);
      res.send(result);
    });

    app.get('/searchVols', async (req, res) => {
      const search = req.query.title;
      try {
        const result = await volsCollection.find({ title: { $regex: search, $options: 'i' } }).toArray();
        res.send(result);
      } catch (err) {
        console.error('Search error:', err);
        res.status(500).send({ success: false, message: 'Search failed' });
      }
    });

    app.get('/myVols', logger, verifyToken, async (req, res) => {
      const email = req.query.email;

      if(email !== req.decoded.email) {
        return res.status(403).send({message: 'forbiden access'})
      }

      if (!email) return res.status(400).send({ success: false, message: 'Email is required' });
      const result = await volsCollection.find({ organizer_email: email }).toArray();
      res.send(result);
    });

    app.delete('/myVols/:id', logger, verifyToken, async (req, res) => {
      const id = req.params.id;
      const email = req.decoded.email;

      if(email !== req.decoded.email) {
        return res.status(403).send({message: 'forbiden access'})
      }

      const query = { _id: new ObjectId(id) };
      const result = await volsCollection.deleteOne(query);
      res.send(result);
    });

    app.put('/vols/:id', logger, verifyToken, async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = { $set: req.body };
      const result = await volsCollection.updateOne(filter, updatedDoc, options);
      res.send(result);
    });


    app.get('/hasRequested', async (req, res) => {
      const { email, postId } = req.query;
      if (!email || !postId) return res.status(400).send({ success: false, message: 'Missing email or postId' });

      try {
        const exists = await volunteerRequestCollection.findOne({ volunteer_email: email, postId });
        res.send({ success: true, hasRequested: !!exists });
      } catch (err) {
        console.error('Check request error:', err);
        res.status(500).send({ success: false, message: 'Server error' });
      }
    });

    app.get('/', (req, res) => res.send('My Eleventh Assignment Server is Running!'));

    app.listen(port, () => console.log(`Server listening on port ${port}`));
  } catch (err) {
    console.error('DB connection error:', err);
  }
}

run().catch(console.dir);
