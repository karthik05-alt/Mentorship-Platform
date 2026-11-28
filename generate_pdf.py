from fpdf import FPDF

admins = [
    ("Platform Admin", "admin@careerbridge.io", "demo1234"),
    ("Platform Admin (Backup)", "careerbridge553@gmail.com", "demo1234")
]

mentors = [
    ("Karthik Srinivasan (Pavithra Mentor)", "careerbridge.mentor05@gmail.com", "Default@123"),
    ("Sneha Krishnan", "careerbridge.mentor06@gmail.com", "Default@123"),
    ("Ravi Chandran", "careerbridge.mentor07@gmail.com", "Default@123"),
    ("Lakshmi Devi", "careerbridge.mentor08@gmail.com", "Default@123"),
    ("Hari Prasad", "careerbridge.mentor09@gmail.com", "Default@123"),
    ("Swetha Ramesh", "careerbridge.mentor10@gmail.com", "Default@123"),
    ("Mentor 01 (General)", "careerbridge.mentor01@gmail.com", "Default@123"),
    ("Mentor 02 (General)", "careerbridge.mentor02@gmail.com", "Default@123")
]

students = [
    ("Pavithra (Target Mentee)", "pavithraashokkumar0605@gmail.com", "123456"),
    ("Rahul Sharma (Student 01)", "careerbridge.student01@gmail.com", "Default@123"),
    ("Priya Nair (Student 02)", "careerbridge.student02@gmail.com", "Default@123"),
    ("Aravind Kumar (Student 03)", "careerbridge.student03@gmail.com", "Default@123"),
    ("Divya Krishnan (Student 04)", "careerbridge.student04@gmail.com", "Default@123"),
    ("Sanjay Patel S (Student 05)", "careerbridge.student05@gmail.com", "Default@123"),
    ("Meena Raj (Student 06)", "careerbridge.student06@gmail.com", "Default@123"),
    ("Vishnu Prasad (Student 07)", "careerbridge.student07@gmail.com", "Default@123"),
    ("Aishwarya Menon (Student 08)", "careerbridge.student08@gmail.com", "Default@123"),
    ("Naveen Raj (Student 09)", "careerbridge.student09@gmail.com", "Default@123"),
    ("Keerthana Iyer (Student 10)", "careerbridge.student10@gmail.com", "Default@123"),
    ("Karthick Raja", "kr3147116@gmail.com", "123456")
]

pdf = FPDF()
pdf.set_auto_page_break(auto=True, margin=15)
pdf.add_page()

# Header
pdf.set_font("Arial", size=18, style='B')
pdf.cell(0, 10, txt="CareerBridge Platform Credentials", ln=True, align='C')
pdf.set_font("Arial", size=10, style='I')
pdf.cell(0, 6, txt="Internal QA & Administrative Reference", ln=True, align='C')
pdf.ln(6)

def create_section(title, data):
    pdf.set_font("Arial", size=13, style='B')
    pdf.set_fill_color(240, 244, 250)
    pdf.cell(0, 8, txt=title, ln=True, fill=True)
    pdf.ln(2)

    pdf.set_font("Arial", size=9, style='B')
    pdf.set_fill_color(220, 230, 245)
    pdf.cell(65, 8, "Name / Account", border=1, fill=True)
    pdf.cell(85, 8, "Email / Username", border=1, fill=True)
    pdf.cell(40, 8, "Password", border=1, fill=True)
    pdf.ln(8)
    
    pdf.set_font("Arial", size=8)
    for row in data:
        pdf.cell(65, 7, row[0], border=1)
        pdf.cell(85, 7, row[1], border=1)
        pdf.cell(40, 7, row[2], border=1)
        pdf.ln(7)
    pdf.ln(4)

create_section("Administrator Accounts", admins)
create_section("Mentor Accounts", mentors)
create_section("Student Accounts", students)

pdf.output("E:/demo1/Career/credentials.pdf")
print("credentials.pdf generated successfully")
