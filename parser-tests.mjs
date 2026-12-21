import assert from 'node:assert/strict'
import {parse} from './ApplyKit/parse.js'
const read=s=>Object.fromEntries(parse(s))
const p=read('Senior Software Engineer\nAsha Rao\nBengaluru, Karnataka, India\nasha@example.org • +91 98765 43210\nhttps://linkedin.com/in/asha?trk=123\nExperience\nAcme Ltd | Senior Software Engineer | Jan 2023 - Present\nEducation\nB.Tech in Computer Science | Tech University\n2022\nCGPA: 8.75/10\nProjects\nhttps://example.org/project\nReferences\nPhone: 9876543210')
console.log(p)
for(const [key,value] of Object.entries({first:'Asha',last:'Rao',city:'Bengaluru',state:'Karnataka',country:'India',email:'asha@example.org',phone:'+91 98765 43210',company:'Acme Ltd',title:'Senior Software Engineer',degree:'B.Tech',major:'Computer Science',school:'Tech University',grad:'2022',gpa:'8.75',linkedin:'https://linkedin.com/in/asha',website:undefined}))assert.equal(p[key],value,key)
assert.equal(read('Education\nSmith University\n2010 - 2014\nReferences\nJohn Doe\njohn@example.com').email,undefined)
assert.equal(read('Ángel D’Souza\n2018 - 2021\n2021 - 2025').last,'D’Souza')
assert.equal(read('lucy1234567890@example.com').phone,undefined)
assert.equal(read('Skills\nPython, SQL\nJava, Kotlin').location,undefined)
assert.equal(read('EXPERIENCE\nFrontend Developer\nAtlas Inc.\nMay 2018 - June 2022').company,'Atlas Inc.')
// labeled email
assert.equal(read('Jane Doe\nE-mail: jane@example.com\n').email,'jane@example.com','labeled email')
// degree + institution on one line
const edu1=read('Jane Doe\nEducation\nB.Tech, IIT Madras | 2022\n')
assert.equal(edu1.degree,'B.Tech','inline degree')
assert.equal(edu1.school,'IIT Madras','inline school')
console.log('parser tests passed')
