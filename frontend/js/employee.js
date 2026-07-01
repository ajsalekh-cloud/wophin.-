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
const chatModalBackdrop = document.getElementById('chat-modal-backdrop');
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
let activeChatApplicationId = null;

// Notification helpers
const employeeNotificationKey = 'hirewave-notifications-employee';
let employeeNotifications = [];

function loadEmployeeNotifications() {
    try {
        const saved = localStorage.getItem(employeeNotificationKey);
        employeeNotifications = saved ? JSON.parse(saved) : [];
    } catch (error) {
        employeeNotifications = [];
    }
    renderEmployeeNotifications();
}

function saveEmployeeNotifications() {
    localStorage.setItem(employeeNotificationKey, JSON.stringify(employeeNotifications.slice(0, 12)));
    renderEmployeeNotifications();
}

function addEmployeeNotification(title, message, type = 'info') {
    const notification = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title,
        message,
        type,
        time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    };
    employeeNotifications = [notification, ...employeeNotifications].slice(0, 12);
    saveEmployeeNotifications();
    showToast(message, false);
}

function renderEmployeeNotifications() {
    const list = document.getElementById('employee-notify-list');
    const badge = document.getElementById('employee-notify-badge');
    const panel = document.getElementById('employee-notify-panel');
    if (!list || !badge) return;

    badge.textContent = employeeNotifications.length;
    if (employeeNotifications.length === 0) {
        list.innerHTML = '<div class="notification-empty">You are all caught up.</div>';
        return;
    }

    list.innerHTML = employeeNotifications.map(note => `
        <div class="notification-item">
            <strong>${note.title}</strong>
            <p>${note.message}</p>
            <small>${note.time}</small>
        </div>
    `).join('');

    if (panel) {
        panel.style.display = panel.style.display === 'block' ? 'block' : 'none';
    }
}

function toggleEmployeeNotifications() {
    const panel = document.getElementById('employee-notify-panel');
    if (!panel) return;
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
    renderEmployeeNotifications();
}

function clearEmployeeNotifications() {
    employeeNotifications = [];
    saveEmployeeNotifications();
}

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
function canChatWithApplicant(app) {
    const status = (app.status || '').toLowerCase();
    return ['approved', 'offered'].includes(status);
}

function getChatStorageKey(appId) {
    return `hirewave-chat-${appId}`;
}

function loadChatMessages(appId) {
    try {
        const saved = localStorage.getItem(getChatStorageKey(appId));
        return saved ? JSON.parse(saved) : [{ role: 'system', text: 'Hi! I can help with questions about your approved application, next steps, or documentation.', time: 'now' }];
    } catch (error) {
        return [{ role: 'system', text: 'Hi! I can help with questions about your approved application, next steps, or documentation.', time: 'now' }];
    }
}

function saveChatMessages(appId, messages) {
    localStorage.setItem(getChatStorageKey(appId), JSON.stringify(messages));
}

function renderChatMessages(appId) {
    if (!chatMessages) return;
    const messages = loadChatMessages(appId);
    chatMessages.innerHTML = messages.map(msg => `
        <div class="chat-bubble ${msg.role === 'user' ? 'user' : 'system'}">
            ${msg.text}
            <small>${msg.time}</small>
        </div>
    `).join('');
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function openChatModal(appId) {
    const app = allApps.find(item => item.id === appId);
    if (!app || !canChatWithApplicant(app)) return;

    activeChatApplicationId = appId;
    document.getElementById('chat-modal-title').textContent = `💬 Ask about ${app.jobTitle}`;
    renderChatMessages(appId);
    chatModalBackdrop.classList.add('open');
}

function closeChatModal() {
    chatModalBackdrop.classList.remove('open');
    activeChatApplicationId = null;
    if (chatInput) chatInput.value = '';
}

function submitChatMessage(event) {
    event.preventDefault();
    if (!activeChatApplicationId || !chatInput) return;

    const text = chatInput.value.trim();
    if (!text) return;

    const app = allApps.find(item => item.id === activeChatApplicationId);
    if (!app) return;

    const messages = loadChatMessages(activeChatApplicationId);
    messages.push({ role: 'user', text, time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) });

    const autoReply = text.toLowerCase().includes('document')
        ? 'Thanks for your question. We’ll send the needed documents and onboarding details shortly.'
        : text.toLowerCase().includes('salary')
            ? 'We can review compensation details and any follow-up questions with the hiring team.'
            : 'Thanks for reaching out. The team will follow up with you shortly about your approved application.';

    messages.push({ role: 'system', text: autoReply, time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) });
    saveChatMessages(activeChatApplicationId, messages);
    renderChatMessages(activeChatApplicationId);
    chatInput.value = '';
    addEmployeeNotification('Chat message sent', `Your question about "${app.jobTitle}" is ready for follow-up.`, 'chat');
}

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
                ${canChatWithApplicant(app) ? `<button class="btn btn-secondary" style="padding: 8px 12px; font-size: 13px;" onclick="event.stopPropagation(); openChatModal('${app.id}')">💬 Ask a Question</button>` : ''}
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
        addEmployeeNotification('Application submitted', `Your application for ${job.title} has been sent.`, 'apply');
    } else {
        showToast('Error submitting application. Please try again.');
    }
}

// Event Listeners for Filters
searchInput.addEventListener('input', renderJobs);
salaryRange.addEventListener('input', (e) => {
    salaryDisplay.textContent = `EUR/GBP/INR ${e.target.value}k+`;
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
            addEmployeeNotification('Application update', `Your application for "${app.jobTitle}" is now ${app.status}.`, 'status');
        }
    });

    if (currentTab === 'jobs') {
        renderJobs();
    } else {
        renderApplications();
    }
}, 4000);

// Auto-run recommendations for newly signed-up candidates
async function triggerWelcomeRecommendations() {
    const profile = JSON.parse(localStorage.getItem('signupProfile') || 'null');
    const shouldRun = new URLSearchParams(window.location.search).get('welcome') === '1' && profile;

    if (!shouldRun) return;

    const resume = profile.resume || profile.headline || '';
    const skills = profile.skills || '';
    const experience = profile.experience ? `${profile.experience} years` : '';
    const salary = '';

    if (!resume && !skills) return;

    addEmployeeNotification('AI recommendations ready', 'Your personalized recommendations are ready to review.', 'ai');
    openRecommendationModal();

    const recForm = document.getElementById('rec-form');
    if (recForm) {
        document.getElementById('rec-resume').value = resume;
        document.getElementById('rec-skills').value = skills;
        document.getElementById('rec-experience').value = experience;
        document.getElementById('rec-salary').value = salary;
    }

    const resultsContainer = document.getElementById('rec-results');
    const resultsDiv = document.getElementById('rec-results-container');
    resultsDiv.innerHTML = '<div style="text-align: center; padding: 20px;">🤖 Preparing your personalized recommendations...</div>';
    resultsContainer.style.display = 'block';

    const data = await getJobRecommendations(resume, skills, experience, salary);
    if (data.recommendations.length === 0) {
        resultsDiv.innerHTML = '<p style="color: var(--text-secondary);">We could not find strong matches yet, but your profile is ready for future roles.</p>';
    } else {
        let html = `<p style="color: var(--text-secondary); margin-bottom: 16px; font-style: italic;">${data.summary}</p>`;

        data.recommendations.forEach((rec) => {
            html += `
                <div class="glass-card" style="padding: 16px; margin-bottom: 12px;">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
                        <div>
                            <h4 style="margin: 0 0 4px 0;">${rec.title}</h4>
                            <div style="color: var(--text-secondary); font-size: 14px;">${rec.company}</div>
                        </div>
                        <div style="background: rgba(59, 130, 246, 0.1); color: var(--employee-start); padding: 6px 12px; border-radius: 6px; font-weight: 600; font-size: 13px;">
                            ${rec.matchScore}% Match
                        </div>
                    </div>
                    <div style="font-size: 13px; color: var(--text-secondary); margin-bottom: 10px;">
                        📍 ${rec.location || 'TBD'} | 💰 ${rec.salary || 'TBD'} | ⏱️ ${rec.type || 'TBD'}
                    </div>
                    <div style="font-size: 13px; color: var(--text-secondary); line-height: 1.5;">
                        <strong>Why it matches:</strong>
                        <ul style="margin: 4px 0 0 0; padding-left: 20px;">
                            ${rec.reasons.slice(0, 3).map(r => `<li>${r}</li>`).join('')}
                        </ul>
                    </div>
                    <button class="btn btn-employee" style="width: 100%; margin-top: 12px; font-size: 13px; padding: 8px;" onclick="event.stopPropagation(); closeRecommendationModal(); openDrawer('${rec.jobId}')">View Details</button>
                </div>
            `;
        });

        html += `
            <div style="margin-top: 24px; padding-top: 24px; border-top: 2px solid var(--border-color);">
                <h4 style="margin-bottom: 16px; color: var(--text-primary);">📋 All Available Jobs</h4>
                <div id="available-jobs-list" style="display: grid; gap: 12px;">
                    <div style="text-align: center; padding: 20px; color: var(--text-secondary);">Loading available jobs...</div>
                </div>
            </div>
        `;

        resultsDiv.innerHTML = html;

        const allJobs = await getJobs();
        const availableJobsDiv = resultsDiv.querySelector('#available-jobs-list');
        if (allJobs.length === 0) {
            availableJobsDiv.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No jobs available at the moment.</p>';
        } else {
            let jobsHtml = '';
            allJobs.forEach(job => {
                jobsHtml += `
                    <div class="glass-card" style="padding: 12px; cursor: pointer; transition: all 0.2s;" onmouseover="this.style.background='rgba(59, 130, 246, 0.05)'" onmouseout="this.style.background=''" onclick="closeRecommendationModal(); openDrawer('${job.id}')">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <h5 style="margin: 0 0 4px 0; font-size: 14px;">${job.title}</h5>
                                <div style="color: var(--text-secondary); font-size: 12px; margin-bottom: 6px;">${job.company}</div>
                                <div style="font-size: 12px; color: var(--text-muted);">📍 ${job.location} | 💰 ${job.salary}</div>
                            </div>
                            <div style="font-size: 12px; background: rgba(99, 102, 241, 0.1); padding: 4px 8px; border-radius: 4px; white-space: nowrap; margin-left: 12px;">${job.type}</div>
                        </div>
                    </div>
                `;
            });
            availableJobsDiv.innerHTML = jobsHtml;
        }
    }

    localStorage.removeItem('signupProfile');
}

function openRecommendationModal() {
    document.getElementById('rec-modal-backdrop').classList.add('open');
}

function closeRecommendationModal() {
    document.getElementById('rec-modal-backdrop').classList.remove('open');
    document.getElementById('rec-form').reset();
    document.getElementById('rec-results').style.display = 'none';
}

// Submit recommendation request
async function submitRecommendationRequest(event) {
    event.preventDefault();
    
    const resume = document.getElementById('rec-resume').value;
    const skills = document.getElementById('rec-skills').value;
    const experience = document.getElementById('rec-experience').value;
    const salary = document.getElementById('rec-salary').value;

    if (!resume && !skills) {
        showToast('Please provide either your resume or skills');
        return;
    }

    // Show loading state
    const resultsContainer = document.getElementById('rec-results');
    const resultsDiv = document.getElementById('rec-results-container');
    resultsDiv.innerHTML = '<div style="text-align: center; padding: 20px;">🤖 Analyzing your qualifications...</div>';
    resultsContainer.style.display = 'block';

    // Call AI recommendation API
    const data = await getJobRecommendations(resume, skills, experience, salary);

    if (data.recommendations.length === 0) {
        resultsDiv.innerHTML = '<p style="color: var(--text-secondary);">No recommendations found. Try providing more details about your experience.</p>';
    } else {
        // Display recommendations
        let html = `<p style="color: var(--text-secondary); margin-bottom: 16px; font-style: italic;">${data.summary}</p>`;
        
        data.recommendations.forEach((rec, idx) => {
            html += `
                <div class="glass-card" style="padding: 16px; margin-bottom: 12px;">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
                        <div>
                            <h4 style="margin: 0 0 4px 0;">${rec.title}</h4>
                            <div style="color: var(--text-secondary); font-size: 14px;">${rec.company}</div>
                        </div>
                        <div style="background: rgba(59, 130, 246, 0.1); color: var(--employee-start); padding: 6px 12px; border-radius: 6px; font-weight: 600; font-size: 13px;">
                            ${rec.matchScore}% Match
                        </div>
                    </div>
                    <div style="font-size: 13px; color: var(--text-secondary); margin-bottom: 10px;">
                        📍 ${rec.location || 'TBD'} | 💰 ${rec.salary || 'TBD'} | ⏱️ ${rec.type || 'TBD'}
                    </div>
                    <div style="font-size: 13px; color: var(--text-secondary); line-height: 1.5;">
                        <strong>Why it matches:</strong>
                        <ul style="margin: 4px 0 0 0; padding-left: 20px;">
                            ${rec.reasons.slice(0, 3).map(r => `<li>${r}</li>`).join('')}
                        </ul>
                    </div>
                    <button class="btn btn-employee" style="width: 100%; margin-top: 12px; font-size: 13px; padding: 8px;" onclick="event.stopPropagation(); closeRecommendationModal(); openDrawer('${rec.jobId}')">View Details</button>
                </div>
            `;
        });

        // Add available jobs section
        html += `
            <div style="margin-top: 24px; padding-top: 24px; border-top: 2px solid var(--border-color);">
                <h4 style="margin-bottom: 16px; color: var(--text-primary);">📋 All Available Jobs</h4>
                <div id="available-jobs-list" style="display: grid; gap: 12px;">
                    <div style="text-align: center; padding: 20px; color: var(--text-secondary);">Loading available jobs...</div>
                </div>
            </div>
        `;

        resultsDiv.innerHTML = html;

        // Fetch and display all available jobs
        const allJobs = await getJobs();
        const availableJobsDiv = resultsDiv.querySelector('#available-jobs-list');
        
        if (allJobs.length === 0) {
            availableJobsDiv.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No jobs available at the moment.</p>';
        } else {
            let jobsHtml = '';
            allJobs.forEach(job => {
                jobsHtml += `
                    <div class="glass-card" style="padding: 12px; cursor: pointer; transition: all 0.2s;" onmouseover="this.style.background='rgba(59, 130, 246, 0.05)'" onmouseout="this.style.background=''" onclick="closeRecommendationModal(); openDrawer('${job.id}')">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <h5 style="margin: 0 0 4px 0; font-size: 14px;">${job.title}</h5>
                                <div style="color: var(--text-secondary); font-size: 12px; margin-bottom: 6px;">${job.company}</div>
                                <div style="font-size: 12px; color: var(--text-muted);">
                                    📍 ${job.location} | 💰 ${job.salary}
                                </div>
                            </div>
                            <div style="font-size: 12px; background: rgba(99, 102, 241, 0.1); padding: 4px 8px; border-radius: 4px; white-space: nowrap; margin-left: 12px;">
                                ${job.type}
                            </div>
                        </div>
                    </div>
                `;
            });
            availableJobsDiv.innerHTML = jobsHtml;
        }
    }
}

document.getElementById('employee-notify-btn')?.addEventListener('click', toggleEmployeeNotifications);
document.getElementById('employee-notify-clear')?.addEventListener('click', clearEmployeeNotifications);
chatForm?.addEventListener('submit', submitChatMessage);
window.addEventListener('click', (event) => {
    const panel = document.getElementById('employee-notify-panel');
    const button = document.getElementById('employee-notify-btn');
    if (panel && button && !panel.contains(event.target) && !button.contains(event.target)) {
        panel.style.display = 'none';
    }
});

// Initial Render
async function renderAll() {
    await reloadCache();
    renderJobs();
    loadEmployeeNotifications();
    await triggerWelcomeRecommendations();
}

renderAll();
