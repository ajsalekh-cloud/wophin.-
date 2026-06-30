// Employee portal interactivity
let activeJobId = null;
let currentTab = 'jobs';
let allJobs = [];
let allApps = [];

// DOM Elements
const listingsView = document.getElementById('listings-view');
const applicationsView = document.getElementById('applications-view');
const searchInput = document.getElementById('search-input');
const salaryRange = document.getElementById('salary-range');
const salaryDisplay = document.getElementById('salary-range-display');
const applicationsCountBadge = document.getElementById('applications-count');

const drawerBackdrop = document.getElementById('drawer-backdrop');
const jobDrawer = document.getElementById('job-drawer');
const drawerBody = document.getElementById('drawer-body-content');
const drawerApplyBtn = document.getElementById('drawer-apply-btn');

const applyModalBackdrop = document.getElementById('apply-modal-backdrop');
const applyForm = document.getElementById('apply-form');

// Toast notifications helper
function showToast(message, isRecruiter = false) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${isRecruiter ? 'toast-recruiter' : ''}`;
    toast.innerHTML = `
        <div style="font-size: 18px;">${isRecruiter ? '💼' : '✨'}</div>
        <div>
            <div style="font-weight: 700; font-size: 14px;">${isRecruiter ? 'Recruiter Notification' : 'Success'}</div>
            <div style="font-size: 13px; color: var(--text-secondary); margin-top: 2px;">${message}</div>
        </div>
    `;
    container.appendChild(toast);

    // Auto-remove after 4 seconds
    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('animationend', () => toast.remove());
    }, 4000);
}

// Salary parser
function getMinSalary(salaryStr) {
    if (!salaryStr) return 0;
    const parts = salaryStr.split('-');
    if (parts.length > 0) {
        const firstPart = parts[0].replace(/[^0-9]/g, '');
        const val = parseInt(firstPart);
        if (isNaN(val)) return 0;
        if (val < 1000) return val; // e.g., 150 representing $150k
        return val / 1000; // e.g., 150000 -> 150
    }
    return 0;
}

// Filter jobs logic
function getFilteredJobs() {
    const jobs = allJobs;
    const query = searchInput.value.toLowerCase().trim();
    const minSalary = parseInt(salaryRange.value);
    
    // Checked job types
    const checkedTypes = Array.from(document.querySelectorAll('input[name="job-type"]:checked'))
        .map(cb => cb.value);
        
    // Checked location settings
    const checkedLocations = Array.from(document.querySelectorAll('input[name="location-type"]:checked'))
        .map(cb => cb.value);

    return jobs.filter(job => {
        // Keyword Search
        const matchesQuery = !query || 
            job.title.toLowerCase().includes(query) || 
            job.company.toLowerCase().includes(query) || 
            job.location.toLowerCase().includes(query) ||
            job.description.toLowerCase().includes(query);

        // Job Type
        const matchesType = checkedTypes.includes(job.type);

        // Workplace Setting
        const isRemote = job.location.toLowerCase().includes('remote');
        let matchesLocation = false;
        if (checkedLocations.includes('remote') && isRemote) {
            matchesLocation = true;
        }
        if (checkedLocations.includes('hybrid')) {
            if (!isRemote || job.location.toLowerCase().includes('hybrid') || job.location.toLowerCase().includes('on-site')) {
                matchesLocation = true;
            }
        }

        // Salary Limit
        const matchesSalary = getMinSalary(job.salary) >= minSalary;

        return matchesQuery && matchesType && matchesLocation && matchesSalary;
    });
}

// Render Job Listings
function renderJobs() {
    listingsView.innerHTML = '';
    const filtered = getFilteredJobs();

    if (filtered.length === 0) {
        listingsView.innerHTML = `
            <div class="glass-card empty-state">
                <div class="empty-state-icon">🔍</div>
                <h3>No Matching Positions Found</h3>
                <p>Try broadening your keywords, increasing your search scope, or resetting filters.</p>
            </div>
        `;
        return;
    }

    filtered.forEach(job => {
        const card = document.createElement('div');
        card.className = 'glass-card job-card';
        card.id = `job-card-${job.id}`;
        card.onclick = () => openDrawer(job.id);
        
        card.innerHTML = `
            <div class="job-card-main">
                <div class="job-company-logo">${job.logoText}</div>
                <div class="job-card-details">
                    <h3>${job.title}</h3>
                    <div class="job-company-name">${job.company}</div>
                    <div class="job-meta-tags">
                        <span class="meta-tag">📍 ${job.location}</span>
                        <span class="meta-tag">⏱️ ${job.type}</span>
                        <span class="meta-tag salary">💰 ${job.salary}</span>
                    </div>
                </div>
            </div>
            <div class="job-card-actions">
                <button class="btn btn-secondary" onclick="event.stopPropagation(); openDrawer('${job.id}')">View Details</button>
            </div>
        `;
        listingsView.appendChild(card);
    });
}

// Render Applications
function renderApplications() {
    applicationsView.innerHTML = '';
    const apps = allApps;
    
    // Update badge count
    applicationsCountBadge.textContent = apps.length;

    if (apps.length === 0) {
        applicationsView.innerHTML = `
            <div class="glass-card empty-state">
                <div class="empty-state-icon">📁</div>
                <h3>No Applications Yet</h3>
                <p>Explore current job opportunities and submit your profile to get started.</p>
            </div>
        `;
        return;
    }

    apps.forEach(app => {
        const card = document.createElement('div');
        card.className = 'glass-card job-card applicant-card';
        
        card.innerHTML = `
            <div class="job-card-main">
                <div class="job-company-logo" style="background: rgba(59, 130, 246, 0.05); color: var(--color-applied);">${app.company.charAt(0)}</div>
                <div class="job-card-details">
                    <h3>${app.jobTitle}</h3>
                    <div class="job-company-name">${app.company}</div>
                    <div class="job-meta-tags">
                        <span class="meta-tag">📅 Applied: ${app.appliedDate}</span>
                        <span class="meta-tag">📄 Resume: ${app.resumeName}</span>
                    </div>
                </div>
            </div>
            <div class="job-card-actions">
                <span class="badge-status ${app.status}">${app.status}</span>
            </div>
        `;
        applicationsView.appendChild(card);
    });
}

// Switch navigation tabs
async function switchTab(tab) {
    currentTab = tab;
    const tabJobsBtn = document.getElementById('tab-jobs');
    const tabAppsBtn = document.getElementById('tab-applications');

    if (tab === 'jobs') {
        tabJobsBtn.classList.add('active');
        tabAppsBtn.classList.remove('active');
        listingsView.style.display = 'grid';
        applicationsView.style.display = 'none';
        await reloadCache();
        renderJobs();
    } else {
        tabJobsBtn.classList.remove('active');
        tabAppsBtn.classList.add('active');
        listingsView.style.display = 'none';
        applicationsView.style.display = 'grid';
        await reloadCache();
        renderApplications();
    }
}

// Drawer Controller
function openDrawer(jobId) {
    const job = allJobs.find(j => j.id === jobId);
    if (!job) return;

    activeJobId = jobId;
    
    // Check if user has already applied
    const hasApplied = allApps.some(app => app.jobId === jobId);

    let requirementsHTML = job.requirements.map(req => `<li>${req}</li>`).join('');
    let benefitsHTML = job.benefits.map(ben => `<li>${ben}</li>`).join('');

    drawerBody.innerHTML = `
        <div class="drawer-job-header">
            <div class="job-company-logo" style="width: 64px; height: 64px; font-size: 24px;">${job.logoText}</div>
            <div class="drawer-job-title">
                <h2>${job.title}</h2>
                <div class="drawer-job-company">${job.company}</div>
            </div>
        </div>
        
        <div class="drawer-job-meta">
            <div class="drawer-meta-item">
                <div class="drawer-meta-lbl">Salary Range</div>
                <div class="drawer-meta-val" style="color: #fbbf24;">${job.salary}</div>
            </div>
            <div class="drawer-meta-item">
                <div class="drawer-meta-lbl">Location</div>
                <div class="drawer-meta-val">📍 ${job.location}</div>
            </div>
            <div class="drawer-meta-item">
                <div class="drawer-meta-lbl">Job Type</div>
                <div class="drawer-meta-val">⏱️ ${job.type}</div>
            </div>
        </div>

        <div class="drawer-section">
            <h3>Job Description</h3>
            <p>${job.description}</p>
        </div>

        <div class="drawer-section">
            <h3>Core Requirements</h3>
            <ul>${requirementsHTML}</ul>
        </div>

        <div class="drawer-section">
            <h3>Benefits & Perks</h3>
            <ul>${benefitsHTML}</ul>
        </div>
    `;

    if (hasApplied) {
        drawerApplyBtn.textContent = 'Already Applied';
        drawerApplyBtn.disabled = true;
        drawerApplyBtn.style.opacity = '0.6';
        drawerApplyBtn.style.cursor = 'not-allowed';
    } else {
        drawerApplyBtn.textContent = 'Apply For Role';
        drawerApplyBtn.disabled = false;
        drawerApplyBtn.style.opacity = '1';
        drawerApplyBtn.style.cursor = 'pointer';
        drawerApplyBtn.onclick = () => openApplyModal(job);
    }

    drawerBackdrop.classList.add('open');
    jobDrawer.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeDrawer() {
    drawerBackdrop.classList.remove('open');
    jobDrawer.classList.remove('open');
    document.body.style.overflow = 'auto';
    activeJobId = null;
}

// Modal Controllers
function openApplyModal(job) {
    document.getElementById('apply-modal-title').textContent = `Apply for ${job.title} at ${job.company}`;
    applyModalBackdrop.classList.add('open');
}

function closeApplyModal() {
    applyModalBackdrop.classList.remove('open');
    applyForm.reset();
}

// Submit Job Application
async function submitApplication(event) {
    event.preventDefault();
    if (!activeJobId) return;

    const job = allJobs.find(j => j.id === activeJobId);
    if (!job) return;

    const name = document.getElementById('apply-name').value;
    const email = document.getElementById('apply-email').value;
    const resumeInput = document.getElementById('apply-resume');
    const cover = document.getElementById('apply-cover').value;
    const fitAnswer = document.getElementById('apply-q-fit').value;
    const noticeAnswer = document.getElementById('apply-q-notice').value;
    const salaryAnswer = document.getElementById('apply-q-salary').value;

    const resumeName = resumeInput.files.length > 0 ? resumeInput.files[0].name : 'resume.pdf';

    const newApp = await addApplication({
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        applicantName: name,
        applicantEmail: email,
        resumeName: resumeName,
        coverLetter: cover,
        fitAnswer: fitAnswer,
        noticeAnswer: noticeAnswer,
        salaryAnswer: salaryAnswer
    });

    closeApplyModal();
    closeDrawer();
    
    if (newApp) {
        await reloadCache();
        renderJobs();
        renderApplications();
        switchTab('applications');
        showToast(`Successfully applied to ${job.title} at ${job.company}!`);
    } else {
        showToast('Error submitting application. Please try again.');
    }
}

// Event Listeners for Filters
searchInput.addEventListener('input', renderJobs);
salaryRange.addEventListener('input', (e) => {
    salaryDisplay.textContent = `$${e.target.value},000+`;
    renderJobs();
});

document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
    checkbox.addEventListener('change', renderJobs);
});

// Cache reloader
async function reloadCache() {
    allJobs = await getJobs();
    allApps = await getApplications();
    applicationsCountBadge.textContent = allApps.length;
}

// Set up periodic cache reload for live updates (database changes)
setInterval(async () => {
    // Keep track of application statuses to show toast on updates
    const previousAppsMap = new Map(allApps.map(a => [a.id, a.status]));
    
    await reloadCache();
    
    // Check for status updates to notify candidate
    allApps.forEach(app => {
        const prevStatus = previousAppsMap.get(app.id);
        if (prevStatus && prevStatus !== app.status) {
            showToast(`Your application status for "${app.jobTitle}" at ${app.company} has been updated to "${app.status}".`);
        }
    });

    if (currentTab === 'jobs') {
        renderJobs();
    } else {
        renderApplications();
    }
}, 4000);

// Initial Render
async function renderAll() {
    await reloadCache();
    renderJobs();
}

renderAll();
