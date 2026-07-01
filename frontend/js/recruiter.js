// Recruiter Workspace Interactivity
let currentRecruiterTab = 'postings';
let allJobs = [];
let allApps = [];

// DOM Elements
const postingsView = document.getElementById('postings-view');
const applicantsView = document.getElementById('applicants-view');
const postModalBackdrop = document.getElementById('post-modal-backdrop');
const postForm = document.getElementById('post-form');
const recApplicantsCountBadge = document.getElementById('rec-applicants-count');

// Stats Counters
const statActivePostings = document.getElementById('stat-active-postings');
const statTotalApplicants = document.getElementById('stat-total-applicants');
const statInReview = document.getElementById('stat-in-review');

// Notification helpers
const recruiterNotificationKey = 'hirewave-notifications-recruiter';
let recruiterNotifications = [];

function loadRecruiterNotifications() {
    try {
        const saved = localStorage.getItem(recruiterNotificationKey);
        recruiterNotifications = saved ? JSON.parse(saved) : [];
    } catch (error) {
        recruiterNotifications = [];
    }
    renderRecruiterNotifications();
}

function saveRecruiterNotifications() {
    localStorage.setItem(recruiterNotificationKey, JSON.stringify(recruiterNotifications.slice(0, 12)));
    renderRecruiterNotifications();
}

function addRecruiterNotification(title, message, type = 'info') {
    const notification = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title,
        message,
        type,
        time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    };
    recruiterNotifications = [notification, ...recruiterNotifications].slice(0, 12);
    saveRecruiterNotifications();
    showToast(message);
}

function renderRecruiterNotifications() {
    const list = document.getElementById('recruiter-notify-list');
    const badge = document.getElementById('recruiter-notify-badge');
    if (!list || !badge) return;

    badge.textContent = recruiterNotifications.length;
    if (recruiterNotifications.length === 0) {
        list.innerHTML = '<div class="notification-empty">No updates yet.</div>';
        return;
    }

    list.innerHTML = recruiterNotifications.map(note => `
        <div class="notification-item">
            <strong>${note.title}</strong>
            <p>${note.message}</p>
            <small>${note.time}</small>
        </div>
    `).join('');
}

function toggleRecruiterNotifications() {
    const panel = document.getElementById('recruiter-notify-panel');
    if (!panel) return;
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
    renderRecruiterNotifications();
}

function clearRecruiterNotifications() {
    recruiterNotifications = [];
    saveRecruiterNotifications();
}

function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast toast-recruiter';
    toast.innerHTML = `
        <div style="font-size: 18px;">💼</div>
        <div>
            <div style="font-weight: 700; font-size: 14px;">Workspace Notice</div>
            <div style="font-size: 13px; color: var(--text-secondary); margin-top: 2px;">${message}</div>
        </div>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('animationend', () => toast.remove());
    }, 4000);
}

// Reload in-memory cache from server
async function reloadCache() {
    allJobs = await getJobs();
    allApps = await getApplications();
}

// Compute & Render Statistics Metrics
function renderStats() {
    const jobs = allJobs;
    const apps = allApps;
    const inReview = apps.filter(a => ['shortlisted', 'interviewing', 'offered'].includes(a.status)).length;

    statActivePostings.textContent = jobs.length;
    statTotalApplicants.textContent = apps.length;
    statInReview.textContent = inReview;
    recApplicantsCountBadge.textContent = apps.length;
}

// Render active listings
function renderPostings() {
    postingsView.innerHTML = '';
    const jobs = allJobs;

    if (jobs.length === 0) {
        postingsView.innerHTML = `
            <div class="glass-card empty-state">
                <div class="empty-state-icon">💼</div>
                <h3>No Active Job Openings</h3>
                <p>Click "Post New Job" in the top-right to publish your first listing.</p>
            </div>
        `;
        return;
    }

    jobs.forEach(job => {
        const card = document.createElement('div');
        card.className = 'glass-card job-card';
        
        card.innerHTML = `
            <div class="job-card-main">
                <div class="job-company-logo" style="background: rgba(99, 102, 241, 0.05); color: var(--recruiter-start);">${job.logoText}</div>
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
                <button class="btn btn-secondary" style="border-color: rgba(239, 68, 68, 0.3); color: #ef4444;" onclick="deleteJobPostingAction('${job.id}')">Remove Post</button>
            </div>
        `;
        postingsView.appendChild(card);
    });
}

// Render Received Candidate Applications
function renderApplicants() {
    applicantsView.innerHTML = '';
    const apps = allApps;

    if (apps.length === 0) {
        applicantsView.innerHTML = `
            <div class="glass-card empty-state">
                <div class="empty-state-icon">👥</div>
                <h3>No Applications Received Yet</h3>
                <p>Once job seekers apply for your open listings, they will show up here.</p>
            </div>
        `;
        return;
    }

    apps.forEach(app => {
        const card = document.createElement('div');
        card.className = 'glass-card job-card applicant-card';
        
        card.innerHTML = `
            <div class="job-card-main" style="flex-grow: 1;">
                <div class="job-company-logo" style="background: rgba(99, 102, 241, 0.05); color: var(--recruiter-start);">${app.applicantName.charAt(0).toUpperCase()}</div>
                <div class="job-card-details">
                    <h3>${app.applicantName}</h3>
                    <div class="job-company-name" style="color: var(--text-primary); font-weight: 600;">Applying for: ${app.jobTitle} (${app.company})</div>
                    <div class="job-meta-tags" style="margin-top: 6px;">
                        <span class="meta-tag">✉️ ${app.applicantEmail}</span>
                        <span class="meta-tag">📄 Resume: ${app.resumeName}</span>
                    </div>
                    ${app.coverLetter ? `
                        <div style="font-size: 13px; color: var(--text-muted); background: rgba(0,0,0,0.15); padding: 10px; border-radius: 6px; margin-top: 10px; border-left: 2px solid var(--recruiter-start);">
                            <strong>Cover Note:</strong> "${app.coverLetter}"
                        </div>
                    ` : ''}
                    ${app.fitAnswer || app.noticeAnswer || app.salaryAnswer ? `
                        <div style="font-size: 13px; color: var(--text-secondary); background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-color); padding: 12px; border-radius: var(--radius-md); margin-top: 10px; display: flex; flex-direction: column; gap: 8px;">
                            <div style="font-weight: 600; color: var(--recruiter-start); font-size: 12px; text-transform: uppercase; letter-spacing: 0.03em;">Screening Q&A</div>
                            ${app.fitAnswer ? `<div><strong>Why fit:</strong> ${app.fitAnswer}</div>` : ''}
                            <div style="display: flex; gap: 16px; flex-wrap: wrap;">
                                ${app.noticeAnswer ? `<div><strong>Notice Period:</strong> ${app.noticeAnswer}</div>` : ''}
                                ${app.salaryAnswer ? `<div><strong>Expected Salary:</strong> ${app.salaryAnswer}</div>` : ''}
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
            
            <div class="applicant-actions" style="margin-left: 20px; flex-shrink: 0;">
                <select class="status-dropdown ${app.status}" onchange="changeStatus('${app.id}', this.value)" style="padding: 10px 16px;">
                    <option value="applied" ${app.status === 'applied' ? 'selected' : ''}>Applied</option>
                    <option value="shortlisted" ${app.status === 'shortlisted' ? 'selected' : ''}>Shortlisted</option>
                    <option value="interviewing" ${app.status === 'interviewing' ? 'selected' : ''}>Interviewing</option>
                    <option value="offered" ${app.status === 'offered' ? 'selected' : ''}>Offered</option>
                    <option value="rejected" ${app.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                </select>
            </div>
        `;
        applicantsView.appendChild(card);
    });
}

// Switch between workspace tabs
async function switchRecruiterTab(tab) {
    currentRecruiterTab = tab;
    const tabPostingsBtn = document.getElementById('tab-postings');
    const tabApplicantsBtn = document.getElementById('tab-applicants');

    if (tab === 'postings') {
        tabPostingsBtn.classList.add('active');
        tabApplicantsBtn.classList.remove('active');
        postingsView.style.display = 'grid';
        applicantsView.style.display = 'none';
        await reloadCache();
        renderPostings();
    } else {
        tabPostingsBtn.classList.remove('active');
        tabApplicantsBtn.classList.add('active');
        postingsView.style.display = 'none';
        applicantsView.style.display = 'grid';
        await reloadCache();
        renderApplicants();
    }
}

// Modal Controllers
function openPostModal() {
    postModalBackdrop.classList.add('open');
}

function closePostModal() {
    postModalBackdrop.classList.remove('open');
    postForm.reset();
}

// Submit and publish new job
async function submitJob(event) {
    event.preventDefault();

    const title = document.getElementById('job-title').value;
    const company = document.getElementById('job-company').value;
    const locationVal = document.getElementById('job-location').value;
    const type = document.getElementById('job-type').value;
    const salary = document.getElementById('job-salary').value;
    const description = document.getElementById('job-desc').value;
    const reqsText = document.getElementById('job-reqs').value;
    const benefitsText = document.getElementById('job-benefits').value;

    const requirements = reqsText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const benefits = benefitsText.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    const saved = await addJob({
        title,
        company,
        location: locationVal,
        type,
        salary,
        description,
        requirements,
        benefits
    });

    closePostModal();
    if (saved) {
        await reloadCache();
        renderAllUI();
        addRecruiterNotification('Job posted', `Published "${title}" at ${company}.`, 'job');
    } else {
        showToast('Error publishing job listing. Please try again.');
    }
}

// Change candidate selection pipeline status
async function changeStatus(appId, newStatus) {
    const updated = await updateApplicationStatus(appId, newStatus);
    if (updated) {
        await reloadCache();
        renderAllUI();
        addRecruiterNotification('Status updated', `Pipeline updated to "${newStatus}".`, 'status');
    } else {
        showToast('Error updating status.');
    }
}

// Remove job posting
async function deleteJobPostingAction(jobId) {
    const res = await deleteJobPosting(jobId);
    if (res) {
        await reloadCache();
        renderAllUI();
        showToast('Job posting and associated applications removed.');
    } else {
        showToast('Error removing job post.');
    }
}

// Welcome prompt for newly signed-up recruiters
function triggerWelcomeRecruiterExperience() {
    const profile = JSON.parse(localStorage.getItem('signupProfile') || 'null');
    const shouldRun = new URLSearchParams(window.location.search).get('welcome') === '1' && profile;
    if (!shouldRun) return;

    addRecruiterNotification('Welcome aboard', `We’ve prepared your workspace and your first hiring recommendations are ready.`, 'welcome');
    localStorage.removeItem('signupProfile');
}

document.getElementById('recruiter-notify-btn')?.addEventListener('click', toggleRecruiterNotifications);
document.getElementById('recruiter-notify-clear')?.addEventListener('click', clearRecruiterNotifications);
window.addEventListener('click', (event) => {
    const panel = document.getElementById('recruiter-notify-panel');
    const button = document.getElementById('recruiter-notify-btn');
    if (panel && button && !panel.contains(event.target) && !button.contains(event.target)) {
        panel.style.display = 'none';
    }
});

// Poller to update recruiter UI
setInterval(async () => {
    // Save count of applicants to alert if new candidate applies
    const prevAppsCount = allApps.length;
    
    await reloadCache();
    
    // Notify recruiter if there is a new applicant
    if (allApps.length > prevAppsCount && prevAppsCount > 0) {
        showToast('New candidate application received!');
    }

    renderAllUI();
}, 4000);

// Render stats and active tab UI
function renderAllUI() {
    renderStats();
    if (currentRecruiterTab === 'postings') {
        renderPostings();
    } else {
        renderApplicants();
    }
}

// Initial Load
async function renderAll() {
    await reloadCache();
    renderAllUI();
    loadRecruiterNotifications();
    triggerWelcomeRecruiterExperience();
}

renderAll();
