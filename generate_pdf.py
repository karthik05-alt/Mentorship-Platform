from fpdf import FPDF
import json

students = [
    ("John Doe", "john.doe@example.com", "Default@123"),
    ("Jane Smith", "jane.smith@example.com", "Default@123"),
    ("Alice Johnson", "alice.j@example.com", "Default@123"),
    ("Bob Brown", "bob.b@example.com", "Default@123"),
    ("Charlie Davis", "charlie.d@example.com", "Default@123"),
    ("Diana Evans", "diana.e@example.com", "Default@123"),
    ("Evan Frank", "evan.f@example.com", "Default@123"),
    ("Fiona Green", "fiona.g@example.com", "Default@123"),
    ("George Harris", "george.h@example.com", "Default@123"),
    ("Hannah Ivy", "hannah.i@example.com", "Default@123"),
    ("Liam Data", "liam.data@example.com", "Default@123"),
    ("Olivia Market", "olivia.market@example.com", "Default@123"),
    ("Noah Design", "noah.design@example.com", "Default@123"),
    ("Emma Product", "emma.product@example.com", "Default@123"),
    ("Oliver Cloud", "oliver.cloud@example.com", "Default@123")
]

mentors = [
    ("Dr. Alan Turing", "alan.turing@example.com", "Default@123"),
    ("Grace Hopper", "grace.hopper@example.com", "Default@123"),
    ("Ada Lovelace", "ada.lovelace@example.com", "Default@123"),
    ("Linus Torvalds", "linus.torvalds@example.com", "Default@123"),
    ("Tim Berners-Lee", "tim.berners@example.com", "Default@123"),
    ("Sophia Stat", "sophia.stat@example.com", "Default@123"),
    ("James Brand", "james.brand@example.com", "Default@123"),
    ("Isabella Pixel", "isabella.pixel@example.com", "Default@123"),
    ("William Strategy", "william.strategy@example.com", "Default@123"),
    ("Mia Server", "mia.server@example.com", "Default@123")
]

pdf = FPDF()
pdf.add_page()

# Title
pdf.set_font("Arial", size=16, style='B')
pdf.cell(200, 10, txt="CareerBridge Platform Credentials", ln=True, align='C')

pdf.ln(10)

def create_table(title, data):
    pdf.set_font("Arial", size=14, style='B')
    pdf.cell(200, 10, txt=title, ln=True)
    pdf.set_font("Arial", size=10, style='B')
    pdf.cell(50, 10, "Name", border=1)
    pdf.cell(80, 10, "Email", border=1)
    pdf.cell(40, 10, "Password", border=1)
    pdf.ln(10)
    
    pdf.set_font("Arial", size=10)
    for row in data:
        pdf.cell(50, 10, row[0], border=1)
        pdf.cell(80, 10, row[1], border=1)
        pdf.cell(40, 10, row[2], border=1)
        pdf.ln(10)

create_table("Student Accounts", students)
pdf.ln(10)
create_table("Mentor Accounts", mentors)

pdf.output("credentials.pdf")
print("PDF generated successfully")
