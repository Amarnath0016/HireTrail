// Seeds or removes the demo user and sample job applications for local testing and previews.

import 'dotenv/config';
import mongoose from 'mongoose';
import connectDatabase from '../config/db.js';
import Application from '../models/Application.js';
import User from '../models/User.js';

const DEMO_EMAIL = 'demo@hiretrail.dev';
const DEMO_PASSWORD = 'demo1234';
const DEMO_NAME = 'Demo User';

// Returns a Date offset by the given number of days from now so seed dates stay relevant.
function daysFromNow(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(10, 0, 0, 0);
  return date;
}

// Builds 18 realistic applications across all five statuses tied to the given demo user ID.
function buildDemoApplications(userId) {
  return [
    {
      user: userId,
      company: 'Razorpay',
      role: 'Backend Developer Intern',
      status: 'interview',
      jobLink: 'https://razorpay.com/jobs',
      location: 'Bengaluru',
      salary: 'INR 35k-45k/month',
      notes: 'Cleared online assessment. Technical round with payments team scheduled.',
      appliedDate: daysFromNow(-12),
      followUpDate: daysFromNow(2),
    },
    {
      user: userId,
      company: 'Swiggy',
      role: 'Software Engineer I',
      status: 'applied',
      jobLink: 'https://careers.swiggy.com',
      location: 'Bengaluru (Hybrid)',
      salary: 'INR 12-15 LPA',
      notes: 'Applied through referral from college senior working on logistics APIs.',
      appliedDate: daysFromNow(-6),
      followUpDate: daysFromNow(4),
    },
    {
      user: userId,
      company: 'Atlassian',
      role: 'Junior Frontend Engineer',
      status: 'interview',
      jobLink: 'https://www.atlassian.com/company/careers',
      location: 'Bengaluru',
      salary: 'INR 16-20 LPA',
      notes: 'HR screen went well. Reviewing React state patterns and accessibility.',
      appliedDate: daysFromNow(-18),
      followUpDate: daysFromNow(1),
    },
    {
      user: userId,
      company: 'Freshworks',
      role: 'Full Stack Developer',
      status: 'offer',
      jobLink: 'https://www.freshworks.com/company/careers',
      location: 'Chennai (Hybrid)',
      salary: 'INR 8-10 LPA',
      notes: 'Received verbal offer after final manager chat. Waiting for written PDF.',
      appliedDate: daysFromNow(-24),
      followUpDate: daysFromNow(3),
    },
    {
      user: userId,
      company: 'Zoho',
      role: 'Member Technical Staff',
      status: 'applied',
      jobLink: 'https://www.zoho.com/careers',
      location: 'Chennai',
      salary: 'INR 6-8 LPA',
      notes: 'Submitted application on Zoho careers portal with updated MERN projects.',
      appliedDate: daysFromNow(-9),
      followUpDate: daysFromNow(-2),
    },
    {
      user: userId,
      company: 'CRED',
      role: 'Backend Engineer Intern',
      status: 'rejected',
      jobLink: 'https://careers.cred.club',
      location: 'Bengaluru',
      salary: 'INR 40k-50k/month',
      notes: 'Rejected after coding test. Practice graph and dynamic programming problems.',
      appliedDate: daysFromNow(-21),
    },
    {
      user: userId,
      company: 'Zerodha',
      role: 'Node.js Developer',
      status: 'wishlist',
      jobLink: 'https://careers.zerodha.com',
      location: 'Remote',
      salary: 'INR 10-14 LPA',
      notes: 'Read their tech blog posts on PostgreSQL and scaling before applying.',
      followUpDate: daysFromNow(5),
    },
    {
      user: userId,
      company: 'Postman',
      role: 'Software Engineering Intern',
      status: 'interview',
      jobLink: 'https://www.postman.com/company/careers',
      location: 'Bengaluru',
      salary: 'INR 40k/month',
      notes: 'Second round focuses on REST API design and debugging scenarios.',
      appliedDate: daysFromNow(-14),
      followUpDate: daysFromNow(0),
    },
    {
      user: userId,
      company: 'Meesho',
      role: 'Associate Software Engineer',
      status: 'applied',
      jobLink: 'https://www.meesho.io/jobs',
      location: 'Bengaluru',
      salary: 'INR 10-12 LPA',
      notes: 'Completed profile questions. Waiting for recruiter to share assessment link.',
      appliedDate: daysFromNow(-4),
      followUpDate: daysFromNow(6),
    },
    {
      user: userId,
      company: 'BrowserStack',
      role: 'Frontend Developer',
      status: 'applied',
      jobLink: 'https://www.browserstack.com/careers',
      location: 'Mumbai (Remote)',
      salary: 'INR 9-12 LPA',
      notes: 'Sent tailored resume highlighting Vite, React 19, and automated testing.',
      appliedDate: daysFromNow(-11),
      followUpDate: daysFromNow(-4),
    },
    {
      user: userId,
      company: 'PhonePe',
      role: 'Software Engineer - Web',
      status: 'rejected',
      jobLink: 'https://www.phonepe.com/careers',
      location: 'Bengaluru',
      salary: 'INR 12-16 LPA',
      notes: 'Position closed after internal transfer. Reapply when new batch opens.',
      appliedDate: daysFromNow(-27),
    },
    {
      user: userId,
      company: 'Flipkart',
      role: 'UI Engineer Intern',
      status: 'wishlist',
      jobLink: 'https://www.flipkartcareers.com',
      location: 'Bengaluru',
      salary: 'INR 30k-40k/month',
      notes: 'Ask alumni contact on LinkedIn for referral before submitting.',
      followUpDate: daysFromNow(2),
    },
    {
      user: userId,
      company: 'Hasura',
      role: 'Developer Experience Intern',
      status: 'applied',
      jobLink: 'https://hasura.io/careers',
      location: 'Remote',
      salary: 'INR 25k-35k/month',
      notes: 'Shared GitHub link to HireTrail project in the cover note.',
      appliedDate: daysFromNow(-3),
    },
    {
      user: userId,
      company: 'Chargebee',
      role: 'Junior Backend Engineer',
      status: 'offer',
      jobLink: 'https://www.chargebee.com/careers',
      location: 'Chennai (Remote)',
      salary: 'INR 7-9 LPA',
      notes: 'Offer letter received. Compare growth opportunities with Freshworks offer.',
      appliedDate: daysFromNow(-28),
      followUpDate: daysFromNow(5),
    },
    {
      user: userId,
      company: 'Groww',
      role: 'Full Stack Intern',
      status: 'interview',
      jobLink: 'https://groww.in/careers',
      location: 'Bengaluru',
      salary: 'INR 35k/month',
      notes: 'Take-home task submitted on time. Expecting review call shortly.',
      appliedDate: daysFromNow(-15),
      followUpDate: daysFromNow(-1),
    },
    {
      user: userId,
      company: 'Infosys',
      role: 'System Engineer Specialist',
      status: 'applied',
      jobLink: 'https://www.infosys.com/careers',
      location: 'Pune',
      salary: 'INR 6-8 LPA',
      notes: 'Applied under specialist programmer track; awaiting interview slot email.',
      appliedDate: daysFromNow(-8),
      followUpDate: daysFromNow(-5),
    },
    {
      user: userId,
      company: 'Paytm',
      role: 'React Developer',
      status: 'rejected',
      jobLink: 'https://paytm.com/careers',
      location: 'Noida',
      salary: 'INR 8-11 LPA',
      notes: 'Recruiter mentioned they needed 2+ years of production experience.',
      appliedDate: daysFromNow(-22),
    },
    {
      user: userId,
      company: 'Notion',
      role: 'Software Engineer Intern',
      status: 'wishlist',
      jobLink: 'https://www.notion.so/careers',
      location: 'Hyderabad (Hybrid)',
      salary: 'INR 45k-55k/month',
      notes: 'Polish portfolio case study and update resume bullet points first.',
    },
  ];
}

// Deletes the demo user and all of their applications so repeated seeds never duplicate data.
async function deleteDemoData() {
  const existingUser = await User.findOne({ email: DEMO_EMAIL });

  if (!existingUser) {
    console.log(`No existing demo user found for ${DEMO_EMAIL}`);
    return;
  }

  const deletedApps = await Application.deleteMany({ user: existingUser._id });
  await User.deleteOne({ _id: existingUser._id });
  console.log(`Deleted demo user ${DEMO_EMAIL} and ${deletedApps.deletedCount} applications`);
}

// Connects to MongoDB, resets demo data, optionally inserts fresh records, and closes cleanly.
async function runSeed() {
  const isDestroy = process.argv.includes('--destroy');

  try {
    await connectDatabase();
    await deleteDemoData();

    if (!isDestroy) {
      const demoUser = await User.create({
        name: DEMO_NAME,
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      });

      const sampleApplications = buildDemoApplications(demoUser._id);
      await Application.insertMany(sampleApplications);
      console.log(`Created demo user ${DEMO_EMAIL} with ${sampleApplications.length} applications`);
    }
  } catch (error) {
    console.error('Seed script failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

runSeed();
