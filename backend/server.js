const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const Groq = require('groq-sdk');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://ajsalekh_db_user:alekh2005@cluster0.qp3li8y.mongodb.net/hirewave';
const frontendPath = path.join(__dirname, '..', 'frontend');

// Initialize Groq client
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(frontendPath));

app.get('/', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// MongoDB Connection
mongoose.connect(MONGODB_URI)
    .then(() => {
        console.log('Connected to MongoDB successfully!');
        seedDefaultJobs();
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err);
    });

// Schemas & Models
const JobSchema = new mongoose.Schema({
    title: { type: String, required: true },
    company: { type: String, required: true },
    location: { type: String, required: true },
    type: { type: String, required: true },
    salary: { type: String, required: true },
    postedDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
    logoText: { type: String, required: true },
    description: { type: String, required: true },
    requirements: [{ type: String }],
    benefits: [{ type: String }]
});

const ApplicationSchema = new mongoose.Schema({
    jobId: { type: String, required: true },
    jobTitle: { type: String, required: true },
    company: { type: String, required: true },
    applicantName: { type: String, required: true },
    applicantEmail: { type: String, required: true },
    resumeName: { type: String, default: 'resume.pdf' },
    coverLetter: { type: String },
    fitAnswer: { type: String },
    noticeAnswer: { type: String },
    salaryAnswer: { type: String },
    status: { type: String, default: 'applied' },
    appliedDate: { type: String, default: () => new Date().toISOString().split('T')[0] }
});

const UserSchema = new mongoose.Schema({
    role: { type: String, enum: ['employee', 'recruiter'], required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String },
    createdDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
    // Employee fields
    headline: { type: String },
    experience: { type: Number },
    location: { type: String },
    skills: { type: String },
    resume: { type: String },
    qualifications: { type: String },
    // Recruiter fields
    jobTitle: { type: String },
    companyName: { type: String },
    companyWebsite: { type: String },
    industry: { type: String },
    companySize: { type: String },
    region: { type: String },
    companyDetails: { type: String },
    hiringNeeds: { type: String },
    benefits: { type: String }
});

const Job = mongoose.model('Job', JobSchema);
const Application = mongoose.model('Application', ApplicationSchema);
const User = mongoose.model('User', UserSchema);

// Initial Seed Data
const DEFAULT_JOBS = [
    {
        title: 'Senior Frontend Architect',
        company: 'Stripe',
        location: 'San Francisco, CA (Hybrid)',
        type: 'Full-Time',
        salary: '$180,000 - $220,000',
        logoText: 'S',
        description: 'Stripe is looking for a Senior Frontend Architect to lead the design and implementation of our next-generation dashboard experience. You will collaborate closely with product design and backend teams to build highly performant, accessible, and beautiful interfaces that power global commerce.',
        requirements: [
            '8+ years of professional web development experience.',
            'Deep expertise in modern JavaScript/TypeScript and frameworks (React, Next.js).',
            'Strong understanding of web performance, browser rendering, and building tools.',
            'Passion for visual polish, micro-interactions, and high-fidelity user experiences.'
        ],
        benefits: [
            'Premium health, dental, and vision insurance.',
            '401(k) matching program.',
            'Annual learning and development stipend.',
            'Flexible hybrid working arrangements.'
        ]
    },
    {
        title: 'Product Designer',
        company: 'Airbnb',
        location: 'Remote (US/Canada)',
        type: 'Full-Time',
        salary: '$140,000 - $175,000',
        logoText: 'A',
        description: 'We are seeking a Product Designer to craft simple, elegant experiences for millions of guests and hosts around the world. In this role, you will lead the end-to-end design lifecycle, from user research and wireframing to high-fidelity visual design and prototyping.',
        requirements: [
            '4+ years of product design experience with a strong portfolio.',
            'Proficiency in Figma, prototyping tools, and working with design systems.',
            'Experience translating user insights into intuitive user flows and page layouts.',
            'Strong communication skills and experience working in collaborative teams.'
        ],
        benefits: [
            'Annual travel credits ($2,000+).',
            'Home office workspace allowance.',
            'Comprehensive wellness programs.',
            'Generous family leave policies.'
        ]
    },
    {
        title: 'Developer Advocate',
        company: 'Vercel',
        location: 'Remote (Global)',
        type: 'Full-Time',
        salary: '$130,000 - $160,000',
        logoText: 'V',
        description: 'Vercel is looking for a Developer Advocate to champion our platforms, framework (Next.js), and developer workflow tools. You will create engaging content, build educational resources, represent Vercel at industry events, and channel developer feedback directly to our product engineering teams.',
        requirements: [
            '3+ years of experience as a developer, advocate, or tech educator.',
            'Strong familiarity with React, Next.js, and serverless architectures.',
            'Proven track record of creating quality content (articles, videos, open-source projects).',
            'Excellent public speaking and community management skills.'
        ],
        benefits: [
            'Work from anywhere in the world.',
            'Top-tier laptop and monitor gear bundle.',
            'Unlimited paid time off (PTO).',
            'Co-working space membership reimbursement.'
        ]
    },
    {
        title: 'Senior Database Engineer',
        company: 'Supabase',
        location: 'Singapore (Relocation Available)',
        type: 'Full-Time',
        salary: '$150,000 - $190,000',
        logoText: '⚡',
        description: 'Supabase, the open-source Firebase alternative, is looking for a Database Engineer specializing in PostgreSQL performance, clustering, and extensions. You will work on optimizing our hosting core, maintaining open-source tools, and assisting enterprise customers with scaling database operations.',
        requirements: [
            '6+ years of PostgreSQL database design and query optimization experience.',
            'Familiarity with replication systems, logical decoding, and database administration.',
            'Strong understanding of C, Rust, or Go for custom database extension work.',
            'Active contributor or enthusiast of open-source software.'
        ],
        benefits: [
            'Competitive equity grants.',
            'Full relocation and housing assistance.',
            'Comprehensive health coverage.',
            'Gym and physical fitness membership benefits.'
        ]
    }
];

async function seedDefaultJobs() {
    try {
        const count = await Job.countDocuments();
        if (count === 0) {
            console.log('No jobs found in database, seeding default openings...');
            await Job.insertMany(DEFAULT_JOBS);
            console.log('Successfully seeded database!');
        }
    } catch (err) {
        console.error('Error seeding database:', err);
    }
}

// API Routes

// Jobs Endpoints
app.get('/api/jobs', async (req, res) => {
    try {
        const jobs = await Job.find().sort({ _id: -1 }); // Sort by newest
        res.json(jobs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/jobs', async (req, res) => {
    try {
        const logoText = req.body.company ? req.body.company.charAt(0).toUpperCase() : '?';
        const newJob = new Job({ ...req.body, logoText });
        const saved = await newJob.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/jobs/:id', async (req, res) => {
    try {
        const deletedJob = await Job.findByIdAndDelete(req.params.id);
        if (!deletedJob) {
            return res.status(404).json({ error: 'Job not found' });
        }
        // Cascade delete applications for this job
        await Application.deleteMany({ jobId: req.params.id });
        res.json({ message: 'Job posting and associated applications removed.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Applications Endpoints
app.get('/api/applications', async (req, res) => {
    try {
        const apps = await Application.find().sort({ _id: -1 });
        res.json(apps);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/applications', async (req, res) => {
    try {
        const newApp = new Application(req.body);
        const saved = await newApp.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.patch('/api/applications/:id', async (req, res) => {
    try {
        const updated = await Application.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true } // Return the updated document
        );
        if (!updated) {
            return res.status(404).json({ error: 'Application not found' });
        }
        res.json(updated);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// AI Job Recommendation Endpoint
app.post('/api/recommend-jobs', async (req, res) => {
    try {
        const { resume, skills, experience, salaryExpectation } = req.body;
        
        if (!resume && !skills) {
            return res.status(400).json({ error: 'Please provide resume text or skills' });
        }

        // Fetch all jobs from database
        const allJobs = await Job.find();

        if (allJobs.length === 0) {
            return res.json({ recommendations: [], message: 'No jobs available' });
        }

        // Format jobs for AI analysis
        const jobsList = allJobs.map(j => 
            `Job: ${j.title} at ${j.company}\nLocation: ${j.location}\nSalary: ${j.salary}\nType: ${j.type}\nRequirements: ${j.requirements.join(', ')}`
        ).join('\n\n');

        const userQualifications = `
Resume/Profile: ${resume || 'Not provided'}
Skills: ${skills || 'Not provided'}
Experience: ${experience || 'Not provided'}
Salary Expectation: ${salaryExpectation || 'Open to discussion'}
        `;

        // Use Groq AI to recommend jobs
        const message = await groq.chat.completions.create({
            messages: [
                {
                    role: "user",
                    content: `You are an expert recruiter. Based on the following user qualifications, recommend the top 3-5 jobs from the available jobs list that best match their profile.

USER QUALIFICATIONS:
${userQualifications}

AVAILABLE JOBS:
${jobsList}

Please respond in JSON format with this structure:
{
  "recommendations": [
    {
      "jobId": "job title",
      "title": "job title",
      "company": "company name",
      "matchScore": 85,
      "reasons": ["reason 1", "reason 2", "reason 3"]
    }
  ],
  "summary": "brief summary of recommendations"
}

Only return the JSON, no additional text.`
                }
            ],
            model: "llama-3.1-8b-instant",
            temperature: 0.7,
            max_tokens: 1024,
        });

        const responseText = message.choices[0]?.message?.content || '';
        
        // Parse AI response
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        const recommendations = jsonMatch ? JSON.parse(jsonMatch[0]) : { recommendations: [], summary: 'Unable to parse recommendations' };

        // Enrich recommendations with actual job data
        const enrichedRecommendations = recommendations.recommendations.map(rec => {
            const job = allJobs.find(j => j.title.toLowerCase().includes(rec.title.toLowerCase()) || j.company.toLowerCase() === rec.company.toLowerCase());
            return {
                ...rec,
                jobId: job?._id,
                salary: job?.salary,
                location: job?.location,
                type: job?.type,
                description: job?.description
            };
        });

        res.json({
            recommendations: enrichedRecommendations,
            summary: recommendations.summary
        });

    } catch (err) {
        console.error('Recommendation error:', err);
        res.status(500).json({ error: 'Failed to generate recommendations: ' + err.message });
    }
});

// Auth Endpoints

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password, role } = req.body;

        if (!email || !password || !role) {
            return res.status(400).json({ message: 'Email, password, and role are required' });
        }

        const user = await User.findOne({ email: String(email).toLowerCase() });
        if (!user) {
            return res.status(401).json({ message: 'No account found with that email' });
        }

        if (user.role !== role) {
            return res.status(401).json({ message: 'This account is registered for a different role' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Incorrect password' });
        }

        res.json({
            message: 'Login successful',
            userId: user._id,
            role: user.role,
            name: `${user.firstName} ${user.lastName}`.trim()
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Login failed: ' + err.message });
    }
});

// Signup endpoint
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { email, password, role, firstName, lastName } = req.body;

        // Validate required fields
        if (!email || !password || !role || !firstName || !lastName) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(409).json({ message: 'Email already registered' });
        }

        // Validate password strength (minimum 8 characters)
        if (password.length < 8) {
            return res.status(400).json({ message: 'Password must be at least 8 characters long' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user
        const newUser = new User({
            ...req.body,
            password: hashedPassword,
            email: email.toLowerCase()
        });

        const savedUser = await newUser.save();

        res.status(201).json({
            message: 'User registered successfully',
            userId: savedUser._id,
            role: savedUser.role
        });
    } catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ message: 'Error creating account: ' + err.message });
    }
});

// Listen
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
