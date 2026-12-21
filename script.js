(function () {
    "use strict";

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    async function fetchWeather() {
        var box = document.getElementById("weather-box");
        if (!box) {
            return;
        }
        try {
            var response = await fetch(
                "https://api.open-meteo.com/v1/forecast?latitude=30.90&longitude=29.53&current_weather=true"
            );
            var data = await response.json();
            if (data && data.current_weather) {
                box.textContent = "Borg El Arab Live Weather: " + data.current_weather.temperature + "°C";
            } else {
                box.textContent = "Borg El Arab Weather: Unavailable";
            }
        } catch (err) {
            box.textContent = "Borg El Arab Weather: Unavailable (Offline)";
        }
    }

    async function loadXmlAnnouncements() {
        var container = document.getElementById("announcements-container");
        if (!container) {
            return;
        }
        try {
            var response = await fetch("events.xml");
            if (!response.ok) {
                throw new Error("Could not load events.xml");
            }
            var xmlText = await response.text();
            var parser = new DOMParser();
            var xmlDoc = parser.parseFromString(xmlText, "application/xml");
            var items = xmlDoc.getElementsByTagName("announcement");

            if (!items.length) {
                container.innerHTML = "<p class='status-msg'>No announcements found.</p>";
                return;
            }

            var html = "";
            for (var i = 0; i < items.length; i++) {
                var title = items[i].getElementsByTagName("title")[0].textContent;
                var date = items[i].getElementsByTagName("date")[0].textContent;
                var msg = items[i].getElementsByTagName("message")[0].textContent;

                html += "<div class='event-card'>" +
                    "<h3>" + escapeHtml(title) + "</h3>" +
                    "<p><strong>" + escapeHtml(date) + "</strong></p>" +
                    "<p>" + escapeHtml(msg) + "</p>" +
                    "</div>";
            }
            container.innerHTML = html;
        } catch (err) {
            container.innerHTML = "<p class='status-msg'>Unable to load XML announcements. Make sure you are running on a local server (XAMPP/Apache).</p>";
        }
    }

    async function fetchEvents(category) {
        var url = "api.php";
        if (category && category !== "All") {
            url += "?category=" + encodeURIComponent(category);
        }
        var response = await fetch(url);
        var data = await response.json();
        if (!response.ok || !data.ok) {
            throw new Error(data.error || "Failed to load events.");
        }
        return data.events;
    }

    function renderEventCards(events) {
        var container = document.getElementById("events-container");
        if (!container) {
            return;
        }
        if (!events.length) {
            container.innerHTML = "<p class='status-msg'>No events found for this category.</p>";
            return;
        }

        var html = "";
        for (var i = 0; i < events.length; i++) {
            var ev = events[i];
            html += "<div class='event-card'>" +
                "<h3>" + escapeHtml(ev.title) + "</h3>" +
                "<p><strong>Category:</strong> " + escapeHtml(ev.category) + "</p>" +
                "<p>Date: " + escapeHtml(ev.event_date) + " | Location: " + escapeHtml(ev.location) + "</p>" +
                "<p>" + escapeHtml(ev.description) + "</p>" +
                "<p><strong>Registered:</strong> " + escapeHtml(ev.registered_count) + "</p>" +
                "</div>";
        }
        container.innerHTML = html;
    }

    function renderAttendanceTable(events) {
        var tbody = document.getElementById("attendance-body");
        if (!tbody) {
            return;
        }
        if (!events.length) {
            tbody.innerHTML = "<tr><td colspan='3'>No events available.</td></tr>";
            return;
        }

        var rows = "";
        for (var i = 0; i < events.length; i++) {
            var ev = events[i];
            rows += "<tr>" +
                "<td>" + escapeHtml(ev.title) + "</td>" +
                "<td>" + escapeHtml(ev.category) + "</td>" +
                "<td>" + escapeHtml(ev.registered_count) + "</td>" +
                "</tr>";
        }
        tbody.innerHTML = rows;
    }

    function populateEventSelect(events) {
        var select = document.getElementById("event-select");
        if (!select) {
            return;
        }
        var html = "<option value=''>-- Choose an event --</option>";
        for (var i = 0; i < events.length; i++) {
            html += "<option value='" + escapeHtml(events[i].id) + "'>" +
                escapeHtml(events[i].title) + " (" + escapeHtml(events[i].category) + ")</option>";
        }
        select.innerHTML = html;
    }

    function validateRsvpForm(eventId, studentId, studentName, studentEmail) {
        var errors = [];
        var idRegex = /^[0-9]{6,12}$/;
        var nameRegex = /^[A-Za-z][A-Za-z\s'-]{2,99}$/;
        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        if (!eventId) {
            errors.push("Please select an event.");
        }
        if (!idRegex.test(studentId)) {
            errors.push("Student ID must be 6 to 12 digits (e.g., 320250321).");
        }
        if (!nameRegex.test(studentName)) {
            errors.push("Full name must be at least 3 letters.");
        }
        if (!emailRegex.test(studentEmail)) {
            errors.push("Please enter a valid email address.");
        }
        return errors;
    }

    function showFeedback(message, type) {
        var box = document.getElementById("form-feedback");
        if (!box) {
            return;
        }
        box.className = "feedback-box " + type;
        box.textContent = message;
    }

    async function refreshEvents(category) {
        try {
            var events = await fetchEvents(category);
            renderEventCards(events);
            renderAttendanceTable(events);
            populateEventSelect(events);
        } catch (err) {
            var container = document.getElementById("events-container");
            if (container) {
                container.innerHTML = "<p class='status-msg'>Error loading events. Start Apache &amp; MySQL in XAMPP and import schema.sql.</p>";
            }
        }
    }

    function initEventsPage() {
        var filterSelect = document.getElementById("category-filter");
        if (filterSelect) {
            filterSelect.addEventListener("change", function () {
                refreshEvents(filterSelect.value);
            });
        }

        var form = document.getElementById("rsvp-form");
        if (form) {
            form.addEventListener("submit", async function (e) {
                e.preventDefault();

                var eventId = document.getElementById("event-select").value.trim();
                var studentId = document.getElementById("student-id").value.trim();
                var studentName = document.getElementById("student-name").value.trim();
                var studentEmail = document.getElementById("student-email").value.trim();

                var clientErrors = validateRsvpForm(eventId, studentId, studentName, studentEmail);
                if (clientErrors.length > 0) {
                    showFeedback(clientErrors.join(" "), "error");
                    return;
                }

                var submitBtn = document.getElementById("rsvp-submit-btn");
                submitBtn.disabled = true;

                try {
                    var response = await fetch("api.php", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            event_id: parseInt(eventId, 10),
                            student_id: studentId,
                            student_name: studentName,
                            student_email: studentEmail
                        })
                    });
                    var result = await response.json();

                    if (!response.ok || !result.ok) {
                        var msg = result.errors ? result.errors.join(" ") : (result.error || "RSVP failed.");
                        showFeedback(msg, "error");
                    } else {
                        showFeedback(result.message + " Total registered: " + result.registered_count, "success");
                        form.reset();
                        await refreshEvents(filterSelect ? filterSelect.value : "All");
                    }
                } catch (err) {
                    showFeedback("Network error while submitting RSVP.", "error");
                } finally {
                    submitBtn.disabled = false;
                }
            });
        }
    }

    window.addEventListener("DOMContentLoaded", function () {
        fetchWeather();
        var page = document.body.getAttribute("data-page");
        if (page === "home") {
            refreshEvents("All");
            loadXmlAnnouncements();
        } else if (page === "events") {
            refreshEvents("All");
            initEventsPage();
        } else if (page === "clubs") {
            refreshEvents("Club");
        } else if (page === "workshops") {
            refreshEvents("Workshop");
        } else if (page === "attendance") {
            refreshEvents("All");
        }
    });
})();
