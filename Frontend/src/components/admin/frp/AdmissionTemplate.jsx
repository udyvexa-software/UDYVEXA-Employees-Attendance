import React from "react";
import logo from "../../../assets/AspireLogo.webp";
import stamp from "../../../assets/AspireLogo.webp";

const PageWrapper = ({ children }) => (
  <div className="w-[210mm] max-w-[210mm] min-h-[297mm] bg-white text-gray-800 p-10 mx-auto box-border flex flex-col page-break">
    {children}
  </div>
);

const Header = () => (
  <div className="flex items-center justify-between border-b-4 border-blue-700 pb-4 mb-6">
    <img src={logo} alt="Aspire Next" className="h-14 w-auto object-contain" />
    <div className="text-right text-sm leading-snug">
      <p className="font-semibold">AspireNext Academy Private Limited</p>
      <p>CIN: U85500TS2024PTC190185</p>
      <p>HITEC City, Kondapur, Hyderabad – 500084</p>
      <p className="text-blue-700">admissions@aspirenext.in</p>
    </div>
  </div>
);

const Footer = () => (
  <div className="border-t mt-auto pt-2 text-xs text-gray-600 flex justify-between">
    <p>
      Office Address: 5th Floor, Western Aqua, HITEC City, Kondapur, Hyderabad
      Telangana – 500084
    </p>
    <p>admissions@aspirenext.in</p>
  </div>
);

export const AdmissionTemplate = ({
  date = new Date().toLocaleDateString(),
  admissionId = "N/A",
  studentName = "Student",
  programName = "Training Program",
}) => {
  return (
    <>
      {/* PAGE 1 */}
      <PageWrapper>
        <Header />

        <div className="flex justify-end text-sm mb-6">
          <div>
            <p>
              <strong>Date:</strong> {date}
            </p>
            <p>
              <strong>Admission ID:</strong> {admissionId}
            </p>
          </div>
        </div>

        <h1 className="text-xl font-bold text-center mb-8">
          Student Admission Welcome Letter
        </h1>

        <p className="mb-4">
          Dear <strong>{studentName}</strong>,
        </p>

        <p className="mb-4">
          Warm greetings from <strong>Aspire Next Academy Pvt Ltd!</strong>
        </p>

        <p className="mb-4 leading-relaxed">
          We are delighted to welcome you to the Aspire Next learning community.
          Congratulations on successfully securing admission into our{" "}
          <strong>{programName}</strong>. You have taken an important step
          toward building a strong academic foundation and a successful career.
        </p>

        <p className="mb-4 leading-relaxed">
          At Aspire Next Academy, our mission is to{" "}
          <strong>“Aspire Your Dream”</strong> by providing structured training,
          real-world projects, career guidance, and placement-focused support
          throughout your learning journey.
        </p>

        <p className="mb-3 leading-relaxed">
          Our team is committed to supporting you with:
        </p>

        <ul className="list-disc list-inside mb-4 leading-relaxed">
          <li>Industry-oriented curriculum</li>
          <li>Practical projects &amp; assessments</li>
          <li>Continuous mentoring &amp; guidance</li>
          <li>Career readiness &amp; placement assistance</li>
        </ul>

        <p className="leading-relaxed">
          We wish you great success and look forward to being a part of your
          growth and achievements.
        </p>

        <p className="mt-6 mb-6 font-semibold">Welcome aboard!</p>

        <Footer />
      </PageWrapper>

      {/* PAGE 2 */}
      <PageWrapper>
        <Header />

        <h2 className="text-lg font-bold mb-4">
          100% Refund Policy (Job Assurance Clause)
        </h2>

        <p className="mb-4 leading-relaxed">
          Aspire Next Academy Pvt Ltd offers a 100% Refund Policy subject to the
          following mandatory conditions. The student must strictly comply with
          all terms mentioned below to be eligible for a refund under the Job
          Assurance Clause.
        </p>

        <ol className="list-decimal pl-6 space-y-4 text-sm leading-relaxed">
          <li>
            <strong>Attendance Requirement</strong>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                The student must maintain a minimum of{" "}
                <strong>90% attendance</strong>
                throughout the entire training program.
              </li>
              <li>
                Attendance is calculated across live sessions, assessments, and
                all mandatory activities.
              </li>
              <li>
                Falling below 90% attendance at any stage will make the student
                ineligible for the refund policy.
              </li>
            </ul>
          </li>

          <li>
            <strong>Training Completion</strong>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                Successful completion of the entire training program is
                mandatory.
              </li>
              <li>This includes completion of:</li>
              <ul className="list-disc pl-6 mt-1 space-y-1">
                <li>All modules</li>
                <li>Assignments</li>
                <li>Projects</li>
                <li>Assessments</li>
              </ul>
              <li>
                Non-completion or discontinuation of training at any stage will
                void refund eligibility.
              </li>
            </ul>
          </li>

          <li>
            <strong>Active Job Search & Placement Participation</strong>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                The student must actively apply for relevant job opportunities.
              </li>
              <li>
                The student must attend interviews scheduled by the placement
                team.
              </li>
              <li>
                Participation in mock interviews, career guidance sessions, and
                placement-related activities is mandatory.
              </li>
              <li>
                Proof of job applications and interview participation must be
                submitted whenever requested by the placement team.
              </li>
            </ul>
          </li>

          <li>
            <strong>6-Month Job Search Window</strong>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                The student will be provided up to <strong>6 months</strong>{" "}
                from the training completion date to secure a job.
              </li>
              <li>
                Placement assistance will be provided during this period by
                Aspire Next Academy.
              </li>
              <li>
                If the student does not secure any job within 6 months despite
                meeting all eligibility conditions, they may apply for a refund.
              </li>
            </ul>
          </li>
        </ol>

        <Footer />
      </PageWrapper>

      {/* PAGE 3 */}
      <PageWrapper>
        <Header />

        <ol
          start={5}
          className="list-decimal pl-6 space-y-4 text-sm leading-relaxed mb-6"
        >
          <li>
            <strong>Refund Application Timeline</strong>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                The refund request must be raised within{" "}
                <strong>6 months</strong> from the training completion date.
              </li>
              <li>
                Refund requests raised after this period will not be accepted
                under any circumstances.
              </li>
            </ul>
          </li>

          <li>
            <strong>Refund Amount</strong>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                Upon successful verification of all eligibility conditions,{" "}
                <strong>100% of the program fee paid</strong> will be refunded.
              </li>
              <li>
                The refund will be processed within{" "}
                <strong>30–45 working days</strong> from the date of approval.
              </li>
            </ul>
          </li>

          <li>
            <strong>Disqualification Conditions</strong>
            <p className="mt-2">
              The refund policy will <strong>not</strong> be applicable under
              the following circumstances:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Attendance is below 90%</li>
              <li>Assignments or projects are incomplete</li>
              <li>Interview opportunities are rejected without valid reason</li>
              <li>The student is absent for scheduled interviews</li>
              <li>False information or documents are submitted</li>
              <li>Code of conduct violations occur</li>
            </ul>
          </li>

          <li>
            <strong>Final Authority</strong>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>
                Aspire Next Academy Pvt Ltd reserves the final decision-making
                authority regarding refund eligibility.
              </li>
              <li>
                All decisions will be made after internal verification and
                evaluation of compliance with the refund policy.
              </li>
            </ul>
          </li>
        </ol>

        <Footer />
      </PageWrapper>

      {/* PAGE 4 */}
      <PageWrapper>
        <Header />

        <h2 className="text-lg font-bold mt-10 mb-4">
          Refund Policy Acknowledgment
        </h2>

        <p className="mb-6 leading-relaxed">
          I, <strong>{studentName}</strong>, acknowledge that I have clearly
          understood the 100% Refund Policy, its conditions, and eligibility
          requirements. I agree to comply with all rules and responsibilities
          mentioned above.
        </p>

        <div className="grid grid-cols-2 gap-10 mt-12 mb-6">
          <div>
            <p className="mb-2">Accepted & Acknowledged Student Signature</p>
            <div className="border-b h-10 mb-4"></div>
            <p>
              <strong>Candidate’s Name:</strong> {studentName}
            </p>
            <p>
              <strong>Date:</strong> _______________________
            </p>
          </div>

          <div className="text-center">
            <p className="mb-2 font-semibold">
              For Aspire Next Academy Pvt Ltd
            </p>
            <img src={stamp} alt="Stamp" className="h-24 w-auto object-contain mx-auto my-4" />
            <p>Authorized Signature</p>
          </div>
        </div>

        <Footer />
      </PageWrapper>
    </>
  );
};
