document.addEventListener('DOMContentLoaded', function () {
    const modal = document.getElementById('applyJobModal');
    if (!modal) return;

    modal.addEventListener('show.bs.modal', function (event) {
        const button = event.relatedTarget;
        const jobTitle = button ? button.getAttribute('data-jobtitle') : '';
        const titleEl = document.getElementById('applyJobModalTitle');
        const hiddenField = document.getElementById('jobTitleField');

        if (jobTitle && titleEl) {
            titleEl.innerText = `Apply for ${jobTitle}`;
        }
        if (jobTitle && hiddenField) {
            hiddenField.value = jobTitle;
        }
    });
});

function jobapplication(jobtitle) {
    const form = document.getElementById("applyForm");
    if (!form) return;

    if (window.DT7FormValidator && !window.DT7FormValidator.validateForm(form)) {
        return;
    }

    const nameEl = form.querySelector("#full_name");
    const emailEl = form.querySelector("#email");
    const phoneEl = form.querySelector("#phone");
    const messageEl = form.querySelector("#message");
    const resumeEl = form.querySelector("#resume_file");
    const hiddenTitle = form.querySelector("#jobTitleField");

    const name = nameEl ? nameEl.value.trim() : "";
    const email = emailEl ? emailEl.value.trim() : "";
    const phone = phoneEl ? phoneEl.value.trim() : "";
    const message = messageEl ? messageEl.value.trim() : "";
    const resume = resumeEl && resumeEl.files ? resumeEl.files[0] : null;
    const resolvedTitle = (jobtitle || (hiddenTitle ? hiddenTitle.value : "")).trim();

    if (!resume) {
        alert("Please upload your resume.");
        return;
    }

    const formData = new FormData(form);
    formData.set("full_name", name);
    formData.set("email", email);
    formData.set("phone", phone);
    formData.set("message", message);
    formData.set("job_title", resolvedTitle);
    formData.set("resume", resume);

    const csrfInput = form.querySelector("[name=csrfmiddlewaretoken]") || document.querySelector("[name=csrfmiddlewaretoken]");

    fetch("/apply-job/", {
        method: "POST",
        body: formData,
        headers: csrfInput ? { "X-CSRFToken": csrfInput.value } : {}
    })
        .then(res => res.json())
        .then(data => {
            if (data.status === "success") {
                alert("Application submitted successfully!");
                location.reload();
            } else {
                alert("Error: " + (data.message || "Unable to submit application."));
            }
        })
        .catch(err => {
            console.error(err);
            alert("Something went wrong!");
        });
}
