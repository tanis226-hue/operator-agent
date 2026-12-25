from argparse import ArgumentParser

from docx import Document

parser = ArgumentParser(description="Print the Measure section of a local Word document.")
parser.add_argument("document", help="Path to the source .docx file")
doc = Document(parser.parse_args().document)

# Find and print the Measure section
in_measure = False

for para in doc.paragraphs:
    if para.text.strip():
        if 'Measure' in para.text and 'Current State' in para.text:
            in_measure = True
        if in_measure:
            print(para.text)
            if 'Analyze' in para.text and 'Root-Cause' in para.text:
                break
