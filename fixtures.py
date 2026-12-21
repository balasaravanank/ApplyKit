from reportlab.pdfgen.canvas import Canvas
from docx import Document
text="""Maya Patel
San Francisco, CA 94103
maya@example.com | +1 (415) 555-0100
linkedin.com/in/mayapatel
github.com/mayapatel
Summary
Product designer with 5 years of experience
Experience
Product Designer at Example Co
2020 - Present
Education
Example University
Bachelor of Science in Design
2016 - 2020
Skills: Figma, Illustrator"""
open('sample.txt','w').write(text)
c=Canvas('sample.pdf')
d=Document()
for i,s in enumerate(text.splitlines()):
 c.drawString(50,780-i*22,s)
 d.add_paragraph(s)
c.save()
d.save('sample.docx')
