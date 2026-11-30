require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Item = require('./models/Item');
const Claim = require('./models/Claim');

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.deleteMany({}), Item.deleteMany({}), Claim.deleteMany({})]);

  const hash = (p) => bcrypt.hash(p, 10);
  const admin = await User.create({ name: 'Admin', email: 'admin@campus.test', password: await hash('admin123'), role: 'admin' });
  const asha = await User.create({ name: 'Asha Rao', email: 'asha@campus.test', password: await hash('password123') });
  const ravi = await User.create({ name: 'Ravi Kumar', email: 'ravi@campus.test', password: await hash('password123') });

  const items = await Item.insertMany([
    { type: 'lost', name: 'Black HP Laptop Bag', category: 'Bags', description: 'Black backpack with HP logo, contains a charger and a notebook.', location: 'Library', date: daysAgo(1), owner: asha._id },
    { type: 'found', name: 'Blue Water Bottle', category: 'Accessories', description: 'Steel bottle with a sticker of a mountain on it.', location: 'Cafeteria', date: daysAgo(2), owner: ravi._id },
    { type: 'lost', name: 'Student ID Card', category: 'ID/Cards', description: 'Sai University ID card in a transparent holder.', location: 'Block A', date: daysAgo(3), owner: asha._id },
    { type: 'found', name: 'Casio Scientific Calculator', category: 'Electronics', description: 'Casio fx-991EX found on a desk after the maths lecture.', location: 'Block B Room 204', date: daysAgo(4), owner: ravi._id },
    { type: 'lost', name: 'Hostel Room Keys', category: 'Keys', description: 'Three keys on a red keychain.', location: 'Sports Ground', date: daysAgo(5), owner: ravi._id },
    { type: 'found', name: 'Data Structures Textbook', category: 'Books', description: 'Hardcover textbook with a name written on the first page.', location: 'Library', date: daysAgo(6), owner: asha._id },
    { type: 'lost', name: 'Wireless Earbuds', category: 'Electronics', description: 'White earbuds in a charging case with a scratch on the lid.', location: 'Auditorium', date: daysAgo(7), owner: asha._id },
    { type: 'found', name: 'Grey Hoodie', category: 'Clothing', description: 'Grey zip-up hoodie, size M, left on a bench.', location: 'Main Gate', date: daysAgo(8), owner: ravi._id },
    { type: 'lost', name: 'Prescription Glasses', category: 'Accessories', description: 'Black rectangular frames in a brown case.', location: 'Block C', date: daysAgo(9), owner: ravi._id },
    { type: 'found', name: 'USB Pen Drive 32GB', category: 'Electronics', description: 'Red SanDisk pen drive found in the computer lab.', location: 'Computer Lab', date: daysAgo(10), owner: asha._id },
    { type: 'found', name: 'Black Laptop Backpack', category: 'Bags', description: 'Black backpack found near the reading hall, laptop sleeve inside.', location: 'Library', date: daysAgo(0), owner: ravi._id },
    { type: 'lost', name: 'Umbrella', category: 'Other', description: 'Large navy umbrella with a wooden handle.', location: 'Cafeteria', date: daysAgo(12), owner: asha._id }
  ]);

  await Claim.create({ item: items[1]._id, claimant: asha._id, message: 'This is my bottle, it has the mountain sticker and a dent near the base.' });

  console.log('Seeded: 3 users, ' + items.length + ' items, 1 claim');
  console.log('Admin  -> admin@campus.test / admin123');
  console.log('User 1 -> asha@campus.test / password123');
  console.log('User 2 -> ravi@campus.test / password123');
  await mongoose.disconnect();
}

seed().catch((e) => { console.error(e); process.exit(1); });
