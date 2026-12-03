const fs = require('fs');

const paths = [
  'Backend/routes/aspireRoutes.js',
  'Backend/routes/formsRoutes.js',
  'Backend/routes/formDataRoutes.js',
  'Backend/routes/studentOnboardingRoutes.js',
  'Backend/routes/scholarshipsRoutes.js',
  'Backend/routes/academicPartnersRoutes.js',
  'Backend/routes/frpRoutes.js',
  'Backend/controllers/aspireController.js',
  'Backend/controllers/formsController.js',
  'Backend/controllers/formDataController.js',
  'Backend/controllers/studentOnboardingController.js',
  'Backend/controllers/scholarshipsController.js',
  'Backend/controllers/academicPartnersController.js',
  'Backend/controllers/frpController.js',
  'Backend/tests/studentOnboarding.test.js',
  'Backend/config/student_onboarding_schema.sql',
  'Frontend/src/components/admin/exams',
  'Frontend/src/components/admin/academic-partners',
  'Frontend/src/components/admin/forms',
  'Frontend/src/components/admin/scholarships',
  'Frontend/src/components/admin/student-onboarding',
  'Frontend/src/components/admin/sections/ExamsSection.jsx',
  'Frontend/src/components/admin/sections/FRPSection.jsx',
  'Frontend/src/components/admin/sections/AcademicPartnersSection.jsx',
  'Frontend/src/components/admin/sections/StudentOnboardingSection.jsx',
  'Frontend/src/components/admin/sections/StudentsTabContent.jsx',
  'Frontend/src/components/admin/sections/FormsSection.jsx',
  'Frontend/src/components/admin/sections/ScholarshipsSection.jsx'
];

let removed = 0;
for (const p of paths) {
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true });
    console.log('Removed:', p);
    removed++;
  }
}
console.log('FINISHED: Cleaned ' + removed + ' decommissioned paths.');
