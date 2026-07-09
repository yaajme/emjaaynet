// Simple monthly calendar for the current month

// Grab the elements from your HTML
const currentDateEl = document.querySelector(".calendar-current-date");
const datesListEl   = document.querySelector(".calendar-dates");

// Names of the months for the header
const months = [
    "January", "February", "March", "April", "May", "June",
"July", "August", "September", "October", "November", "December"
];

// Today's date (used to highlight the current day)
const today = new Date();
const todayDate  = today.getDate();
const todayMonth = today.getMonth();
const todayYear  = today.getFullYear();

// Render the calendar for a given month/year
function renderCalendar(month, year) {
    // First and last days of this month
    const firstDayOfMonth    = new Date(year, month, 1).getDay();      // 0 = Sunday
    const lastDateOfMonth    = new Date(year, month + 1, 0).getDate(); // last day
    const lastDatePrevMonth  = new Date(year, month, 0).getDate();     // last day of previous month

    // Set the header text like "November 2025"
    currentDateEl.textContent = `${months[month]} ${year}`;

    let liTags = "";

    // 1) Previous month's trailing days (in lighter color)
    //    These fill the empty cells before the 1st of the month.
    for (let i = firstDayOfMonth; i > 0; i--) {
        liTags += `<li class="inactive">${lastDatePrevMonth - i + 1}</li>`;
    }

    // 2) Current month days
    for (let day = 1; day <= lastDateOfMonth; day++) {
        const isToday =
        day === todayDate &&
        month === todayMonth &&
        year === todayYear;

        liTags += `<li class="${isToday ? "active" : ""}">${day}</li>`;
    }

    // 3) Next month's leading days to fill a full 6x7 grid (42 cells)
    const totalCellsUsed = firstDayOfMonth + lastDateOfMonth;
    const remainingCells = 42 - totalCellsUsed; // 6 rows * 7 days

    for (let day = 1; day <= remainingCells; day++) {
        liTags += `<li class="inactive">${day}</li>`;
    }

    // Put all the <li> elements into the UL
    datesListEl.innerHTML = liTags;
}

// Draw the calendar for the current month when the script loads
renderCalendar(todayMonth, todayYear);
