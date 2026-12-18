
const semesterList = document.getElementById("semesterList");
const result = document.getElementById("result");

let semesterCounter = 0;
let lastReport = null;

const STORAGE_KEY = "bec_cgpa_calculator_v1";

// Grade Point
function getGradePoint(marks) {
    if (marks >= 90) return 10;
    if (marks >= 80) return 9;
    if (marks >= 70) return 8;
    if (marks >= 60) return 7;
    if (marks >= 50) return 6;
    if (marks >= 40) return 5;
    return 0;
}

// Grade
function getGrade(marks) {
    if (marks >= 90) return "S";
    if (marks >= 80) return "A";
    if (marks >= 70) return "B";
    if (marks >= 60) return "C";
    if (marks >= 50) return "D";
    if (marks >= 40) return "E";
    return "F";
}

function format(value) {
    return Number(value).toFixed(2);
}

// Escape HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[ch]));
}

// Add Subject
function addSubject(box) {
    const row = document.createElement("div");
    row.className = "subject-row";

    row.innerHTML = `
        <div class="field">
            <label>Subject Name</label>
            <input class="subject-name" type="text"
                placeholder="Enter subject name">
        </div>

        <div class="field">
            <label>Credits</label>
            <input class="subject-credit" type="number"
                min="0.01" max="30" step="any"
                placeholder="3">
        </div>

        <div class="field">
            <label>Marks (0–100)</label>
            <input class="subject-marks" type="number"
                min="0" max="100" step="any"
                placeholder="Enter marks">
        </div>

        <button class="remove" type="button">×</button>
    `;

    row.querySelector(".remove").onclick = () => {
        row.remove();
        lastReport = null;
        saveData();
    };

    box.appendChild(row);
}

// Add Semester
function addSemester(name = "") {
    semesterCounter++;

    const box = document.createElement("div");
    box.className = "semester-box";

    box.innerHTML = `
        <div class="semester-title">
            <input class="semester-name"
                value="${escapeHTML(name || `Semester ${semesterCounter}`)}">

            <strong class="semester-sgpa">SGPA: 0.00</strong>

            <button class="delete-semester" type="button">×</button>
        </div>

        <div class="subject-header">
            <span>Subject Name</span>
            <span>Credits</span>
            <span>Marks</span>
            <span></span>
        </div>

        <div class="subject-list"></div>

        <div class="semester-bottom">
            <span class="credit-total">Total Credits: 0</span>
            <button class="add button-small add-subject"
                type="button">+ Add Subject</button>
        </div>
    `;

    box.querySelector(".add-subject").onclick = () => {
        addSubject(box.querySelector(".subject-list"));
        saveData();
    };

    box.querySelector(".delete-semester").onclick = () => {
        if (semesterList.children.length === 1) {
            alert("At least one semester is required.");
            return;
        }

        box.remove();
        lastReport = null;
        saveData();
    };

    semesterList.appendChild(box);
    addSubject(box.querySelector(".subject-list"));
    updateMode();
}

// Read Semester Details
function readSemester(box, index) {
    const subjects = [];

    box.querySelectorAll(".subject-row").forEach((row, rowIndex) => {
        const name = row.querySelector(".subject-name").value.trim();
        const creditText = row.querySelector(".subject-credit").value.trim();
        const marksText = row.querySelector(".subject-marks").value.trim();

        if (!name && !creditText && !marksText) return;

        if (!name || !creditText || !marksText) {
            throw new Error(
                `Semester ${index + 1}, Subject ${rowIndex + 1}: Complete all fields.`
            );
        }

        const credits = Number(creditText);
        const marks = Number(marksText);

        if (!Number.isFinite(credits) || credits <= 0 || credits > 30) {
            throw new Error("Credits must be greater than 0 and at most 30.");
        }

        if (!Number.isFinite(marks) || marks < 0 || marks > 100) {
            throw new Error("Marks must be between 0 and 100.");
        }

        const gp = getGradePoint(marks);
        const grade = getGrade(marks);
        const creditPoints = credits * gp;

        subjects.push({
            name,
            credits,
            marks,
            gp,
            grade,
            creditPoints
        });
    });

    if (subjects.length === 0) {
        throw new Error(`Enter at least one subject in Semester ${index + 1}.`);
    }

    const totalCredits = subjects.reduce(
        (sum, s) => sum + s.credits, 0
    );

    const totalPoints = subjects.reduce(
        (sum, s) => sum + s.creditPoints, 0
    );

    return {
        name: box.querySelector(".semester-name").value.trim()
            || `Semester ${index + 1}`,
        subjects,
        totalCredits,
        totalPoints,
        sgpa: totalPoints / totalCredits
    };
}

// Calculate CGPA
function calculateCGPA() {
    try {
        const boxes = [...semesterList.children];

        const semesters = boxes.map((box, index) =>
            readSemester(box, index)
        );

        const totalCredits = semesters.reduce(
            (sum, s) => sum + s.totalCredits, 0
        );

        const totalPoints = semesters.reduce(
            (sum, s) => sum + s.totalPoints, 0
        );

        const cgpa = totalPoints / totalCredits;
        const percentage = cgpa * 10;

        lastReport = {
            semesters,
            totalCredits,
            totalPoints,
            cgpa,
            percentage
        };

        displayResults(lastReport);
        saveData();

    } catch (error) {
        result.innerHTML = `
            <p class="error">${escapeHTML(error.message)}</p>
        `;
    }
}

// Display Results
function displayResults(data) {
    data.semesters.forEach((sem, index) => {
        const box = semesterList.children[index];

        if (box) {
            box.querySelector(".semester-sgpa").textContent =
                `SGPA: ${format(sem.sgpa)}`;

            box.querySelector(".credit-total").textContent =
                `Total Credits: ${format(sem.totalCredits)}`;
        }
    });

    const semesterRows = data.semesters.map(sem => `
        <tr>
            <td>${escapeHTML(sem.name)}</td>
            <td>${format(sem.totalCredits)}</td>
            <td>${format(sem.sgpa)}</td>
        </tr>
    `).join("");

    const subjectRows = data.semesters.map(sem =>
        sem.subjects.map(s => `
            <tr>
                <td>${escapeHTML(s.name)}</td>
                <td>${format(s.credits)}</td>
                <td>${format(s.marks)}</td>
                <td>${s.grade}</td>
                <td>${s.gp}</td>
                <td>${format(s.creditPoints)}</td>
            </tr>
        `).join("")
    ).join("");

    result.innerHTML = `
        <p>Overall CGPA Result</p>

        <div class="score">${format(data.cgpa)} / 10</div>

        <p>Bapatla Engineering College<br>
        R24 – Provisional Grade Scale</p>

        <div class="result-detail">
            <div class="detail">
                <small>Overall CGPA</small>
                <b>${format(data.cgpa)}</b>
            </div>

            <div class="detail">
                <small>Percentage</small>
                <b>${format(data.percentage)}%</b>
            </div>

            <div class="detail">
                <small>Total Credits</small>
                <b>${format(data.totalCredits)}</b>
            </div>

            <div class="detail">
                <small>Total Subjects</small>
                <b>${data.semesters.reduce(
                    (sum, s) => sum + s.subjects.length, 0
                )}</b>
            </div>
        </div>

        <h3>Semester Details</h3>

        <div style="overflow-x:auto">
            <table class="result-table">
                <thead>
                    <tr>
                        <th>Semester</th>
                        <th>Credits</th>
                        <th>SGPA</th>
                    </tr>
                </thead>
                <tbody>${semesterRows}</tbody>
            </table>
        </div>

        <h3>Subject Details</h3>

        <div style="overflow-x:auto">
            <table class="result-table">
                <thead>
                    <tr>
                        <th>Subject</th>
                        <th>Credits</th>
                        <th>Marks</th>
                        <th>Grade</th>
                        <th>GP</th>
                        <th>Points</th>
                    </tr>
                </thead>
                <tbody>${subjectRows}</tbody>
            </table>
        </div>
    `;
}

// Save Data
function saveData() {
    const data = {
        semesters: [...semesterList.children].map(box => ({
            name: box.querySelector(".semester-name").value,
            subjects: [...box.querySelectorAll(".subject-row")].map(row => ({
                name: row.querySelector(".subject-name").value,
                credits: row.querySelector(".subject-credit").value,
                marks: row.querySelector(".subject-marks").value
            }))
        }))
    };

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        console.warn("Could not save data.", error);
    }
}

// Load Data
function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (!saved || !Array.isArray(saved.semesters) ||
            saved.semesters.length === 0) {
            addSemester("Semester 1");
            return;
        }

        saved.semesters.forEach(sem => {
            addSemester(sem.name);

            const box = semesterList.lastElementChild;
            const subjectList = box.querySelector(".subject-list");

            subjectList.innerHTML = "";

            if (Array.isArray(sem.subjects)) {
                sem.subjects.forEach(s => {
                    addSubject(subjectList);

                    const row = subjectList.lastElementChild;

                    row.querySelector(".subject-name").value = s.name || "";
                    row.querySelector(".subject-credit").value = s.credits || "";
                    row.querySelector(".subject-marks").value = s.marks || "";
                });
            }

            if (subjectList.children.length === 0) {
                addSubject(subjectList);
            }
        });

        updateMode();

    } catch (error) {
        console.warn("Could not load saved data.", error);
        semesterList.innerHTML = "";
        semesterCounter = 0;
        addSemester("Semester 1");
    }
}

// Update Mode
function updateMode() {
    const button = document.getElementById("singleMode");

    button.classList.add("active");

    document.getElementById("addSemester").style.display =
        "inline-block";

    [...semesterList.children].forEach(box => {
        box.style.display = "block";
    });
}

// Reset
function resetCalculator() {
    if (!confirm("Are you sure you want to reset all data?")) return;

    localStorage.removeItem(STORAGE_KEY);

    semesterList.innerHTML = "";
    semesterCounter = 0;
    lastReport = null;

    result.innerHTML = `
        <div class="target">🎓</div>
        <p>Your academic results will appear here.</p>
    `;

    addSemester("Semester 1");
    updateMode();
}

// Button Events
document.getElementById("addSemester").onclick = () => {
    addSemester(`Semester ${semesterCounter + 1}`);
    saveData();
};

document.getElementById("calculate").onclick = calculateCGPA;

document.getElementById("reset").onclick = resetCalculator;

document.getElementById("singleMode").onclick = updateMode;

// Auto Save
document.addEventListener("input", event => {
    if (event.target.closest("#calculator")) {
        lastReport = null;
        saveData();
    }
});

// Start Calculator
loadData();
