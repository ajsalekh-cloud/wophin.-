// Shared State Management for HireWave - MongoDB REST API Client
const BASE_URL = '/api';

// Get all jobs
async function getJobs() {
    try {
        const res = await fetch(`${BASE_URL}/jobs`);
        const jobs = await res.json();
        return jobs.map(j => ({ ...j, id: j._id }));
    } catch (err) {
        console.error('Error fetching jobs:', err);
        return [];
    }
}

// Get all applications
async function getApplications() {
    try {
        const res = await fetch(`${BASE_URL}/applications`);
        const apps = await res.json();
        return apps.map(a => ({ ...a, id: a._id }));
    } catch (err) {
        console.error('Error fetching applications:', err);
        return [];
    }
}

// Create new job posting
async function addJob(job) {
    try {
        const res = await fetch(`${BASE_URL}/jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(job)
        });
        const saved = await res.json();
        return { ...saved, id: saved._id };
    } catch (err) {
        console.error('Error adding job:', err);
        return null;
    }
}

// Delete job posting
async function deleteJobPosting(jobId) {
    try {
        const res = await fetch(`${BASE_URL}/jobs/${jobId}`, {
            method: 'DELETE'
        });
        return await res.json();
    } catch (err) {
        console.error('Error deleting job:', err);
        return null;
    }
}

// Create new application
async function addApplication(app) {
    try {
        const res = await fetch(`${BASE_URL}/applications`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(app)
        });
        const saved = await res.json();
        return { ...saved, id: saved._id };
    } catch (err) {
        console.error('Error submitting application:', err);
        return null;
    }
}

// Update application status
async function updateApplicationStatus(appId, newStatus) {
    try {
        const res = await fetch(`${BASE_URL}/applications/${appId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        const updated = await res.json();
        
        // Dispatch local event for same-window updates
        window.dispatchEvent(new CustomEvent('application-status-updated', { 
            detail: { appId, status: newStatus } 
        }));
        
        return { ...updated, id: updated._id };
    } catch (err) {
        console.error('Error updating application status:', err);
        return null;
    }
}

// Get AI job recommendations based on qualifications
async function getJobRecommendations(resume, skills, experience, salaryExpectation) {
    try {
        const res = await fetch(`${BASE_URL}/recommend-jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ resume, skills, experience, salaryExpectation })
        });
        const data = await res.json();
        return data;
    } catch (err) {
        console.error('Error getting recommendations:', err);
        return { recommendations: [], summary: 'Error fetching recommendations' };
    }
}
