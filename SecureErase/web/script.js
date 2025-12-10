let selectedPaths = [];

// Initialize
window.addEventListener('pywebviewready', refreshDrives);

function refreshDrives() {
    const select = document.getElementById("drive-select");
    select.innerHTML = "<option>Loading...</option>";
    window.pywebview.api.list_drives().then(drives => {
        select.innerHTML = "";
        if (drives.length === 0) {
            select.innerHTML = "<option value=''>No drives found</option>";
            return;
        }
        drives.forEach(drive => {
            let option = document.createElement("option");
            option.value = drive;
            option.text = drive;
            select.appendChild(option);
        });
        // Auto-load files for first drive
        loadFiles();
    });
}

function loadFiles() {
    let path = document.getElementById("drive-select").value;
    if (!path) {
        alert("Please enter a path.");
        return;
    }
    document.getElementById("file-list").innerHTML = "Loading...";
    window.pywebview.api.list_files(path).then(files => {
        let html = "<ul>";
        files.forEach(file => {
            // Escape backslashes for JS string
            const safePath = file.path.replace(/\\/g, "\\\\");
            html += `<li>
                        <div class="flex-row" style="justify-content: flex-start; gap: 10px;">
                            <input type="checkbox" value="${file.path}">
                            <span style="flex-grow:1">${file.is_dir ? "[DIR]" : "[FILE]"} ${file.name}</span>
                            <button class="btn-sm" onclick="inspectFile('${safePath}')" style="padding:2px 8px; font-size:0.8rem;">
                                <i class="fas fa-microscope"></i> Inspect
                            </button>
                        </div>
                     </li>`;
        });
        html += "</ul>";
        document.getElementById("file-list").innerHTML = html;
    });
}

function selectAll() {
    document.querySelectorAll('#file-list input[type="checkbox"]').forEach(cb => cb.checked = true);
}

function startWipe() {
    selectedPaths = [];
    document.querySelectorAll('#file-list input[type="checkbox"]:checked').forEach(cb => {
        selectedPaths.push(cb.value);
    });
    if (selectedPaths.length === 0) {
        alert("Please select at least one file/folder.");
        return;
    }

    let algo = document.getElementById("algo").value;
    let verify = document.getElementById("verify").checked;

    document.getElementById("status").innerText = `Wiping using ${algo} algorithm (Verify: ${verify})...\nPlease wait...`;

    window.pywebview.api.wipe(selectedPaths, algo, verify).then(response => {
        document.getElementById("status").innerText = response;
        // Reload files to show they are gone
        loadFiles();
    });
}

function wipeFullOS() {
    let confirmText = document.getElementById("confirm-text").value;
    if (!confirmText) {
        alert("Please type CONFIRM to proceed.");
        return;
    }
    document.getElementById("status").innerText = "Performing full OS wipe...";
    window.pywebview.api.wipe_full_os(confirmText).then(response => {
        document.getElementById("status").innerText = response;
    });
}


function inspectFile(path) {
    if (!path) {
        alert("No file specified for inspection.");
        return;
    }

    document.getElementById("status").innerText = `Inspecting ${path}...`;

    window.pywebview.api.inspect_file(path).then(data => {
        const modal = document.getElementById("hex-modal");
        const content = document.getElementById("hex-content");

        if (data.exists) {
            if (data.type === "directory") {
                content.innerHTML = `<h3 style="color:yellow">Directory Inspector</h3><p>${data.content}</p>`;
            } else {
                content.innerHTML = `
                    <h3>File Inspection: ${data.path}</h3>
                    <p><b>Size:</b> ${data.size} bytes</p>
                    <div style="display:flex; gap:20px; text-align:left; font-family:monospace; background:#000; padding:10px; overflow:auto; max-height:400px; border:1px solid #333;">
                        <div style="color:#0f0; width:70%;">
                            <b>HEX DUMP (First ${data.preview_len} bytes)</b><br>
                            ${data.hex}
                        </div>
                        <div style="color:#fff; width:30%; border-left:1px solid #555; padding-left:10px;">
                            <b>ASCII</b><br>
                            ${data.ascii}
                        </div>
                    </div>
                `;
            }
        } else {
            content.innerHTML = `<h3 style="color:red">File Not Found</h3><p>${data.error}</p><p>This indicates the file has been successfully deleted or wiped from the file system directory.</p>`;
        }

        modal.style.display = "block";
        document.getElementById("status").innerText = "Inspection complete.";
    });
}

function closeHexModal() {
    document.getElementById("hex-modal").style.display = "none";
}

function wipeSelectedDrive() {
    let drive = document.getElementById("drive-select").value;
    if (!drive) { alert("No drive selected."); return; }

    // Safety check for OS drive
    if (drive.toLowerCase().includes("c:")) {
        if (!confirm(`⚠ CRITICAL WARNING: You are selecting the SYSTEM DRIVE (${drive})!\n\nWiping this drive while the OS is running will likely CRASH the system and corrupt the OS.\n\nAre you absolutely sure you want to proceed?`)) return;
    }

    if (!confirm(`⚠ WARNING: YOU ARE ABOUT TO WIPE THE ENTIRE DRIVE [${drive}]!\n\nThis will permanently delete ALL files on this drive.\n\nAre you sure?`)) return;

    let algo = document.getElementById("algo").value;
    let verify = document.getElementById("verify").checked;

    document.getElementById("status").innerText = `Starting WIPE of ENTIRE DRIVE ${drive}...\nPlease wait...`;

    // Pass the drive root as a single item in the list
    window.pywebview.api.wipe([drive], algo, verify).then(response => {
        document.getElementById("status").innerText = response;
        loadFiles(); // Refresh list (should be empty)
    });
}
