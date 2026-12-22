(function () {
	"use strict";

	var recipients = {
		apurva: { name: "Apurva", number: "917718898853" },
		jay: { name: "Jay", number: "918879967995" }
	};

	function showError(form, message) {
		var error = form.querySelector(".im-guest-rsvp__error");
		if (!error) return;
		error.textContent = message;
		error.hidden = !message;
	}

	function getGuestMobile(form) {
		var mobile = form.querySelector('[name="guest_mobile"]');
		if (!mobile || !mobile.value.trim()) return "";

		var countryCode = form.querySelector('[name="guest_mobile_code"]');
		var number = mobile.value.replace(/\D/g, "").replace(/^0+/, "");
		return (countryCode ? countryCode.value : "") + number;
	}

	function getRsvpMessage(form, recipientName) {
		var name = form.querySelector('[name="guest_name"]').value.trim();
		if (!name) {
			showError(form, "Please enter your name before sending your RSVP.");
			form.querySelector('[name="guest_name"]').focus();
			return "";
		}

		var attending = form.dataset.attending === "not_coming" ? "not_coming" : "coming";
		var events = Array.prototype.map.call(
			form.querySelectorAll('.im-guest-rsvp__events-list input[name="selected_events[]"]:checked'),
			function (event) {
				return event.value;
			}
		);

		if (attending === "coming" && !events.length) {
			showError(form, "Please select which celebration(s) you will attend.");
			return "";
		}

		var details = [
			"Hi " + recipientName + "! 💛",
			"",
			"My wedding RSVP for Apurva & Jay:",
			"",
			"Name: " + name,
			"Response: " + (attending === "coming" ? "Happily attending" : "Sorry, I can't attend")
		];

		if (attending === "coming") {
			details.push("Celebrations: " + events.join(", "));
			details.push("Guests: " + (form.querySelector('[name="guest_count"]').value || "1"));
		}

		var guestMobile = getGuestMobile(form);
		if (guestMobile) details.push("Contact: " + guestMobile);

		details.push(
			"",
			attending === "coming"
				? "Looking forward to celebrating with you! ✨"
				: "Wishing you both a beautiful celebration! 💛"
		);

		showError(form, "");
		return details.join("\n");
	}

	function bindWhatsAppButtons() {
		document.querySelectorAll(".im-guest-rsvp__form").forEach(function (form) {
			form.querySelectorAll("[data-rsvp-whatsapp]").forEach(function (button) {
				button.addEventListener("click", function () {
					var recipient = recipients[button.dataset.rsvpWhatsapp];
					if (!recipient || !recipient.number) {
						showError(form, "WhatsApp recipient is unavailable. Please try again.");
						return;
					}

					var message = getRsvpMessage(form, recipient.name);
					if (!message) return;

					var url = "https://wa.me/" + recipient.number + "?text=" + encodeURIComponent(message);
					window.location.assign(url);
				});
			});
		});
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", bindWhatsAppButtons);
	} else {
		bindWhatsAppButtons();
	}
})();
