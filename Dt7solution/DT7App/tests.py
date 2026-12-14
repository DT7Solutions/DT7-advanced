import shutil
import tempfile
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, override_settings
from .models import FormsData, JobApplication
from .validators import validate_email_address, validate_indian_mobile


class ValidatorUnitTests(TestCase):
    def test_valid_mobile_numbers(self):
        for number in ["0123456789", "1234567890", "5876543210", "6000000000", "9876543210"]:
            ok, cleaned, err = validate_indian_mobile(number)
            self.assertTrue(ok, f"Expected valid for {number}, got {err}")
            self.assertEqual(cleaned, number)
            self.assertEqual(err, "")

    def test_invalid_mobile_numbers(self):
        invalid_cases = [
            "",
            "   ",
            "987654321",   # 9 digits
            "98765432101", # 11 digits
            "98765abc10",  # alphabets
            "98765 43210", # space
            "+919876543210", # special char + >10 digits
            "98765-43210",   # hyphen
        ]
        for bad in invalid_cases:
            ok, _, err = validate_indian_mobile(bad)
            self.assertFalse(ok, f"Expected invalid for {bad!r}")
            self.assertTrue(bool(err))

    def test_valid_emails_and_trimming(self):
        ok, cleaned, err = validate_email_address("  user.name+tag@example.com  ")
        self.assertTrue(ok)
        self.assertEqual(cleaned, "user.name+tag@example.com")
        self.assertEqual(err, "")

    def test_invalid_emails(self):
        invalid_cases = [
            "",
            "   ",
            "plainaddress",
            "@example.com",
            "user@",
            "user@domain",
            "user@domain.c",
            "user name@example.com",
            "user..name@example.com",
            "user@.example.com",
        ]
        for bad in invalid_cases:
            ok, _, err = validate_email_address(bad)
            self.assertFalse(ok, f"Expected invalid email for {bad!r}")
            self.assertTrue(bool(err))


class FormViewsValidationTests(TestCase):
    def setUp(self):
        self.client = Client()

    def test_contact_form_requires_first_name_phone_and_valid_email(self):
        # Missing phone
        res = self.client.post("/contact/", {
            "FirstName": "Asha",
            "LastName": "",
            "Phone": "",
            "Email": "asha@example.com",
            "Message": "Hello",
        })
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["status"], "error")
        self.assertIn("phone", res.json()["errors"])

        # Invalid phone (fewer than 10 digits)
        res = self.client.post("/contact/", {
            "FirstName": "Asha",
            "Phone": "587654321",
            "Email": "asha@example.com",
            "Message": "Hello",
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn("phone", res.json()["errors"])

        # Missing first name
        res = self.client.post("/contact/", {
            "FirstName": "   ",
            "Phone": "9876543210",
            "Email": "asha@example.com",
            "Message": "Hello",
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn("name", res.json()["errors"])

        # Invalid email
        res = self.client.post("/contact/", {
            "FirstName": "Asha",
            "Phone": "9876543210",
            "Email": "asha@invalid",
            "Message": "Hello",
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn("email", res.json()["errors"])
        self.assertEqual(FormsData.objects.count(), 0)

    def test_contact_form_valid_submission_trims_and_saves_phone(self):
        res = self.client.post("/contact/", {
            "FirstName": "Asha",
            "LastName": "",
            "Phone": "9876543210",
            "Email": "  asha@example.com  ",
            "purposeOfEnquiry": "Service Enquiry",
            "ServicesInterestedIncontact": ["Branding", "SEO Optimization"],
            "Message": "Interested in SEO services",
        })
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "success")
        obj = FormsData.objects.get()
        self.assertEqual(obj.Name, "Asha")
        self.assertEqual(obj.phone, "9876543210")
        self.assertEqual(obj.email, "asha@example.com")
        self.assertEqual(obj.services_interested, "CONTACT_FORM (Service Enquiry) | Branding, SEO Optimization")

    def test_contact_form_collaboration_purpose(self):
        res = self.client.post("/contact/", {
            "FirstName": "Rohan",
            "LastName": "Mehta",
            "Phone": "9876543210",
            "Email": "rohan@example.com",
            "purposeOfEnquiry": "Collaboration",
            "Message": "Partnering on a campaign",
        })
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "success")
        obj = FormsData.objects.get()
        self.assertEqual(obj.Name, "Rohan Mehta")
        self.assertEqual(obj.services_interested, "CONTACT_FORM (Collaboration)")

    def test_enquiry_form_validation_and_submission(self):
        bad_res = self.client.post("/contact/", {
            "exampleInputName": "Ravi",
            "exampleInputPhone": "12345abc90",
            "exampleInputEmail": "ravi@example.com",
            "purposeOfEnquiry": "Collaboration",
            "exampleInputMessageinfo": "Let's collaborate",
        })
        self.assertEqual(bad_res.status_code, 400)
        self.assertEqual(FormsData.objects.count(), 0)

        ok_res = self.client.post("/contact/", {
            "exampleInputName": "Ravi",
            "exampleInputPhone": "1234567890",
            "exampleInputEmail": " ravi@example.com ",
            "purposeOfEnquiry": "Collaboration",
            "exampleInputMessageinfo": "Let's collaborate",
        })
        self.assertEqual(ok_res.status_code, 200)
        obj = FormsData.objects.get()
        self.assertEqual(obj.phone, "1234567890")
        self.assertEqual(obj.email, "ravi@example.com")

    def test_apply_job_ajax_validation_and_save(self):
        temp_media = tempfile.mkdtemp()
        try:
            with override_settings(MEDIA_ROOT=temp_media):
                resume = SimpleUploadedFile("cv.pdf", b"%PDF-1.4 dummy", content_type="application/pdf")
                bad_res = self.client.post("/apply-job/", {
                    "full_name": "Kiran",
                    "email": "kiran@bad",
                    "phone": "9876543210",
                    "message": "Applying",
                    "job_title": "Developer",
                    "resume": resume,
                })
                self.assertEqual(bad_res.status_code, 400)
                self.assertEqual(JobApplication.objects.count(), 0)

                resume2 = SimpleUploadedFile("cv2.pdf", b"%PDF-1.4 dummy", content_type="application/pdf")
                ok_res = self.client.post("/apply-job/", {
                    "full_name": "Kiran",
                    "email": "  kiran@example.com ",
                    "phone": "7890123456",
                    "message": "Applying",
                    "job_title": "Developer",
                    "resume": resume2,
                })
                self.assertEqual(ok_res.status_code, 200)
                self.assertEqual(ok_res.json()["status"], "success")
                app = JobApplication.objects.get()
                self.assertEqual(app.phone, "7890123456")
                self.assertEqual(app.email, "kiran@example.com")
        finally:
            shutil.rmtree(temp_media, ignore_errors=True)

    def test_pages_render_with_form_validation_assets(self):
        for path in ["/", "/contact/", "/careers/"]:
            resp = self.client.get(path)
            self.assertEqual(resp.status_code, 200)
            self.assertContains(resp, "form_validation.js")
        contact_resp = self.client.get("/contact/")
        self.assertContains(contact_resp, 'id="Phone"')
        self.assertContains(contact_resp, 'name="Phone"')
        self.assertContains(contact_resp, 'id="contactStep1"')
        self.assertContains(contact_resp, 'id="contactStep2"')
        self.assertContains(contact_resp, 'id="contactPurposeOfEnquirySelect"')
        self.assertContains(contact_resp, 'id="contactNextToStep2Btn"')
        self.assertContains(contact_resp, 'id="contactBackToStep1Btn"')
        self.assertNotContains(contact_resp, "tel:+91+91")

    def test_about_routes_and_seo_metadata(self):
        home_resp = self.client.get("/")
        self.assertEqual(home_resp.status_code, 200)
        self.assertNotContains(home_resp, "+91-+91")
        self.assertNotContains(home_resp, "tel:+91+91")
        self.assertNotContains(home_resp, "@@extraClassName")

        guntur_resp = self.client.get("/guntur/about/")
        self.assertEqual(guntur_resp.status_code, 200)
        self.assertContains(guntur_resp, "Best Digital Marketing Services in Guntur")

        hyd_resp = self.client.get("/hyderabad/about/")
        self.assertEqual(hyd_resp.status_code, 200)
        self.assertContains(hyd_resp, "About DT7 Agency – Digital Marketing Agency in Hyderabad")

        vja_resp = self.client.get("/vijayawada/about/")
        self.assertEqual(vja_resp.status_code, 200)
        self.assertContains(vja_resp, "Best Digital Marketing Services in Vijayawada")

        missing_blog_resp = self.client.get("/blog/nonexistent-blog-slug-xyz")
        self.assertEqual(missing_blog_resp.status_code, 404)
