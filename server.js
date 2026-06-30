const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/hirewave';

// Middleware
app.use(cors());
app.use(express.json());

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

const Job = mongoose.model('Job', JobSchema);
const Application = mongoose.model('Application', ApplicationSchema);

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

// Listen
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
