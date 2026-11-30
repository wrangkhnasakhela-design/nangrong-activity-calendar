// ============================
// ระบบปฏิทินกิจกรรม
// ============================

let events = JSON.parse(localStorage.getItem("ntcEvents") || "null")
    || defaultEvents.map(e => ({ ...e }));

let current = new Date();
current.setDate(1);

let admin = false;

const $ = id => document.getElementById(id);

const monthNames = [
    "มกราคม", "กุมภาพันธ์", "มีนาคม",
    "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน",
    "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
];

const today = new Date();

// ============================
// บันทึกข้อมูล
// ============================

function save() {
    localStorage.setItem("ntcEvents", JSON.stringify(events));
}

// ============================
// วันที่
// ============================

function formatDate(d) {
    return d.getFullYear() + "-" +
        String(d.getMonth() + 1).padStart(2, "0") + "-" +
        String(d.getDate()).padStart(2, "0");
}

function thaiDate(date) {
    const d = new Date(date + "T00:00:00");

    return d.toLocaleDateString("th-TH", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

// ============================
// ป้องกันข้อความ HTML
// ============================

function escapeHTML(text = "") {
    return String(text).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

// ============================
// ระบบค้นหาและกรอง
// ============================

function filteredEvents() {

    const q = $("search").value.trim().toLowerCase();
    const audience = $("audience").value;
    const category = $("category").value;

    return events.filter(e => {

        const text = [
            e.name,
            e.place,
            e.owner,
            e.description
        ].join(" ").toLowerCase();

        const searchOK = !q || text.includes(q);

        const audienceOK =
            !audience ||
            e.audience === audience ||
            e.audience === "ทุกคน";

        const categoryOK =
            !category || e.category === category;

        return searchOK && audienceOK && categoryOK;

    });
}

// ============================
// สร้างปฏิทิน
// ============================

function render() {

    $("monthLabel").textContent =
        monthNames[current.getMonth()] +
        " " +
        (current.getFullYear() + 543);

    let start = new Date(
        current.getFullYear(),
        current.getMonth(),
        1
    );

    start.setDate(1 - start.getDay());

    let html = "";

    for (let i = 0; i < 42; i++) {

        const d = new Date(start);
        d.setDate(start.getDate() + i);

        const date = formatDate(d);

        const isToday = date === formatDate(today);
        const isOther = d.getMonth() !== current.getMonth();

        const dayEvents = filteredEvents()
            .filter(e => e.date === date);

        html += `
            <div class="day
                ${isOther ? "other" : ""}
                ${isToday ? "today" : ""}"
                data-date="${date}">

                <div class="daynum">
                    ${d.getDate()}
                    ${isToday ? " •" : ""}
                </div>

                ${dayEvents.slice(0, 3).map(e => `
                    <button class="badge-event cat-${e.category}"
                        data-event="${e.id}">
                        ${escapeHTML(e.name)}
                    </button>
                `).join("")}

                ${dayEvents.length > 3
                    ? `<div class="more">+${dayEvents.length - 3} รายการ</div>`
                    : ""
                }

            </div>
        `;
    }

    $("calendar").innerHTML = html;

    // คลิกวันที่
    $("calendar").querySelectorAll(".day")
        .forEach(day => {

            day.addEventListener("click", e => {

                const btn = e.target.closest("[data-event]");

                if (btn) {
                    showDetail(Number(btn.dataset.event));
                    return;
                }

                showDay(day.dataset.date);

            });

        });

    // คลิกกิจกรรม
    $("calendar").querySelectorAll("[data-event]")
        .forEach(btn => {

            btn.addEventListener("click", e => {

                e.stopPropagation();

                showDetail(Number(btn.dataset.event));

            });

        });

    renderList();
}

// ============================
// แสดงรายการกิจกรรม
// ============================

function renderList() {

    const month =
        current.getFullYear() + "-" +
        String(current.getMonth() + 1).padStart(2, "0");

    const list = filteredEvents()
        .filter(e => e.date.startsWith(month))
        .sort((a, b) => a.date.localeCompare(b.date));

    if (list.length === 0) {
        $("eventList").innerHTML =
            "<p>ไม่มีรายการกิจกรรมในเดือนนี้</p>";
        return;
    }

    $("eventList").innerHTML = list.map(e => `

        <div class="event-list-item">

            <div class="date-chip">
                ${new Date(e.date + "T00:00:00").getDate()}
                <small>
                    ${monthNames[
                        new Date(e.date + "T00:00:00").getMonth()
                    ]}
                </small>
            </div>

            <div>
                <strong>${escapeHTML(e.name)}</strong>

                <small>
                    ${thaiDate(e.date)}
                    ${escapeHTML(e.time || "")}
                    · ${escapeHTML(e.category)}
                    · ${escapeHTML(e.place || "-")}
                </small>
            </div>

            ${admin ? `
                <div class="actions">
                    <button data-edit="${e.id}">แก้ไข</button>
                    <button data-delete="${e.id}">ลบ</button>
                </div>
            ` : ""}

        </div>

    `).join("");

    // ปุ่มแก้ไข
    $("eventList").querySelectorAll("[data-edit]")
        .forEach(btn => {
            btn.onclick = () => editEvent(Number(btn.dataset.edit));
        });

    // ปุ่มลบ
    $("eventList").querySelectorAll("[data-delete]")
        .forEach(btn => {
            btn.onclick = () => deleteEvent(Number(btn.dataset.delete));
        });
}

// ============================
// รายละเอียดกิจกรรม
// ============================

function showDetail(id) {

    const e = events.find(x => x.id === id);

    if (!e) return;

    $("modalTitle").textContent = e.name;

    $("modalContent").innerHTML = `

        <div class="detail">

            <p><strong>วันที่:</strong> ${thaiDate(e.date)}</p>

            <p><strong>เวลา:</strong> ${escapeHTML(e.time || "-")}</p>

            <p><strong>สถานที่:</strong> ${escapeHTML(e.place || "-")}</p>

            <p><strong>หน่วยงาน:</strong> ${escapeHTML(e.owner || "-")}</p>

            <p><strong>ประเภท:</strong> ${escapeHTML(e.category)}</p>

            <p><strong>กลุ่มเป้าหมาย:</strong> ${escapeHTML(e.audience)}</p>

            <p><strong>รายละเอียด:</strong> ${escapeHTML(e.description || "-")}</p>

        </div>

    `;

    $("modal").classList.remove("hidden");
}

// ============================
// แสดงกิจกรรมของวัน
// ============================

function showDay(date) {

    const list = filteredEvents()
        .filter(e => e.date === date);

    $("modalTitle").textContent =
        "กิจกรรมวันที่ " + thaiDate(date);

    if (list.length === 0) {

        $("modalContent").innerHTML =
            "<p>ไม่มีกิจกรรมในวันนี้</p>";

    } else {

        $("modalContent").innerHTML = list.map(e => `

            <p>
                <button class="badge-event cat-${e.category}"
                    data-detail="${e.id}">
                    ${escapeHTML(e.time || "")}
                    ${escapeHTML(e.name)}
                </button>
            </p>

        `).join("");

        $("modalContent").querySelectorAll("[data-detail]")
            .forEach(btn => {

                btn.onclick = () =>
                    showDetail(Number(btn.dataset.detail));

            });

    }

    $("modal").classList.remove("hidden");
}

// ============================
// แก้ไขกิจกรรม
// ============================

function editEvent(id) {

    const e = events.find(x => x.id === id);

    if (!e) return;

    $("formTitle").textContent = "แก้ไขกิจกรรม";

    $("eventId").value = e.id;
    $("eventName").value = e.name;
    $("eventDate").value = e.date;
    $("eventTime").value = e.time || "";
    $("eventPlace").value = e.place || "";
    $("eventOwner").value = e.owner || "";
    $("eventCategory").value = e.category;
    $("eventAudience").value = e.audience;
    $("eventDescription").value = e.description || "";

    $("formModal").classList.remove("hidden");
}

// ============================
// ลบกิจกรรม
// ============================

function deleteEvent(id) {

    if (!confirm("ต้องการลบกิจกรรมนี้หรือไม่?")) return;

    events = events.filter(e => e.id !== id);

    save();

    render();
}

// ============================
// เพิ่มกิจกรรม
// ============================

function newEvent() {

    $("eventForm").reset();

    $("eventId").value = "";

    $("formTitle").textContent = "เพิ่มกิจกรรม";

    $("eventDate").value = formatDate(current);

    $("formModal").classList.remove("hidden");
}

// ============================
// เลื่อนเดือน
// ============================

$("prev").onclick = () => {

    current.setMonth(current.getMonth() - 1);

    render();
};

$("next").onclick = () => {

    current.setMonth(current.getMonth() + 1);

    render();
};

$("today").onclick = () => {

    current = new Date();

    current.setDate(1);

    render();
};

// ============================
// ค้นหาและกรอง
// ============================

["search", "audience", "category"].forEach(id => {

    $(id).addEventListener("input", render);

});

// ============================
// โหมดผู้ดูแล
// ============================

$("modeBtn").onclick = () => {

    admin = !admin;

    $("modeBtn").textContent =
        admin ? "ออกจากโหมดผู้ดูแล" : "โหมดผู้ดูแล";

    if (admin) {

        const button = document.createElement("button");

        button.id = "addBtn";
        button.className = "primary";
        button.textContent = "+ เพิ่มกิจกรรม";

        $("modeBtn").after(button);

        button.onclick = newEvent;

    } else {

        const button = $("addBtn");

        if (button) button.remove();

    }

    render();
};

// ============================
// ปิด Modal
// ============================

$("closeModal").onclick = () => {

    $("modal").classList.add("hidden");

};

$("closeForm").onclick = () => {

    $("formModal").classList.add("hidden");

};

$("modal").onclick = e => {

    if (e.target === $("modal")) {

        $("modal").classList.add("hidden");

    }

};

$("formModal").onclick = e => {

    if (e.target === $("formModal")) {

        $("formModal").classList.add("hidden");

    }

};

// ============================
// บันทึกฟอร์ม
// ============================

$("eventForm").onsubmit = e => {

    e.preventDefault();

    const id = $("eventId").value;

    const item = {

        id: id ? Number(id) : Date.now(),

        name: $("eventName").value,

        date: $("eventDate").value,

        time: $("eventTime").value,

        place: $("eventPlace").value,

        owner: $("eventOwner").value,

        category: $("eventCategory").value,

        audience: $("eventAudience").value,

        description: $("eventDescription").value

    };

    if (id) {

        events = events.map(x =>
            x.id === Number(id) ? item : x
        );

    } else {

        events.push(item);

    }

    save();

    $("formModal").classList.add("hidden");

    current = new Date(item.date + "T00:00:00");

    current.setDate(1);

    render();

};

// ============================
// เริ่มทำงาน
// ============================

render();