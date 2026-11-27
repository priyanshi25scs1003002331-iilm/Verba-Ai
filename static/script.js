// =====================================
// VERBA — MAIN JAVASCRIPT
// =====================================

// Get HTML elements
const inputText = document.getElementById("inputText");
const wordCount = document.getElementById("wordCount");
const charCount = document.getElementById("charCount");

const processBtn = document.getElementById("processBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const originalBox = document.getElementById("originalBox");

const resultBox = document.getElementById("resultBox");
const statusMessage = document.getElementById("statusMessage");

const toneSection = document.getElementById("toneSection");
const toneSelect = document.getElementById("toneSelect");

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeText = document.getElementById("themeText");

const toolButtons = document.querySelectorAll(".tool-btn");

// Currently selected AI tool
let selectedAction = "correct";

// =====================================
// 1. WORD AND CHARACTER COUNTER
// =====================================

function updateCounter() {
  const text = inputText.value;

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  wordCount.textContent = `${words} words`;

  charCount.textContent = `${text.length} / 10,000 characters`;
}

inputText.addEventListener("input", updateCounter);

// =====================================
// 2. CLEAR TEXT
// =====================================

clearBtn.addEventListener("click", function () {
  inputText.value = "";

  originalBox.innerHTML = `
        <p class="placeholder-text">
            Your original text will appear here.
        </p>
    `;

  resultBox.innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">✦</div>
            <h3>Your result will appear here</h3>
            <p>
                Enter your text, select a writing tool
                and let Verba refine your writing.
            </p>
        </div>
    `;

  statusMessage.textContent = "";
  copyBtn.disabled = true;

  updateCounter();
});

// =====================================
// 3. SELECT WRITING TOOL
// =====================================

toolButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    toolButtons.forEach(function (btn) {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    selectedAction = button.dataset.action;

    // Show tone selector only for tone conversion
    if (selectedAction === "tone") {
      toneSection.hidden = false;
    } else {
      toneSection.hidden = true;
    }

    // Update main button text
    const buttonTexts = {
      correct: "Correct My Grammar →",
      rewrite: "Rewrite My Text →",
      tone: "Change My Tone →",
      simplify: "Simplify My Text →",
      analyze: "Analyze My Writing →",
    };

    processBtn.textContent = buttonTexts[selectedAction];

    statusMessage.textContent = "";
  });
});

// =====================================
// 4. PROCESS TEXT USING GEMINI
// =====================================

processBtn.addEventListener("click", async function () {
  const text = inputText.value.trim();

  if (!text) {
    statusMessage.textContent = "Please enter some text first.";

    return;
  }

  // Loading state
  processBtn.disabled = true;
  processBtn.textContent = "Processing your text...";

  statusMessage.textContent = "Verba is working on your writing. Please wait.";

  resultBox.textContent = "Generating your result...";

  copyBtn.disabled = true;

  try {
    const response = await fetch("/api/process", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        text: text,

        action: selectedAction,

        tone: toneSelect.value,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    // Display AI result
    // Convert Markdown into formatted HTML safely
    // Display the original text
    originalBox.textContent = text;

    // Format and display the AI response
    const formattedResult = marked.parse(data.result);

    resultBox.innerHTML = DOMPurify.sanitize(formattedResult);

    // Update status
    statusMessage.textContent = "Your result is ready!";

    copyBtn.disabled = false;
  } catch (error) {
    console.error("Verba Error:", error);

    resultBox.textContent = "Unable to process your text.";

    statusMessage.textContent = "Error: " + error.message;

    copyBtn.disabled = true;
  } finally {
    processBtn.disabled = false;

    const buttonTexts = {
      correct: "Correct My Grammar →",
      rewrite: "Rewrite My Text →",
      tone: "Change My Tone →",
      simplify: "Simplify My Text →",
      analyze: "Analyze My Writing →",
    };

    processBtn.textContent = buttonTexts[selectedAction];
  }
});

// =====================================
// 5. COPY RESULT
// =====================================

copyBtn.addEventListener("click", async function () {
  const textToCopy = resultBox.innerText.trim();

  if (!textToCopy) {
    statusMessage.textContent = "Nothing to copy!";
    return;
  }

  try {
    await navigator.clipboard.writeText(textToCopy);
    statusMessage.textContent = "Result copied successfully!";
  } catch (error) {
    statusMessage.textContent =
      "Unable to copy automatically. Please select and copy manually.";
  }
});

// =====================================
// 6. DARK MODE
// =====================================

function setTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);

  themeIcon.textContent = isDark ? "☀" : "☾";

  themeText.textContent = isDark ? "Light Mode" : "Dark Mode";

  themeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode",
  );

  localStorage.setItem("verba-theme", isDark ? "dark" : "light");
}

// Load saved theme
const savedTheme = localStorage.getItem("verba-theme");

setTheme(savedTheme === "dark");

// Toggle theme
themeToggle.addEventListener("click", function () {
  const isDark = !document.body.classList.contains("dark-mode");

  setTheme(isDark);
});

// =====================================
// 7. INITIAL SETUP
// =====================================

updateCounter();
