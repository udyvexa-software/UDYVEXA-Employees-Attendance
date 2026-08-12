import React from "react";
import logo from "../../../assets/AspireLogo.webp";
import { numberToWords } from "../../../utils/numberToWords";

const PageWrapper = ({ children }) => (
  <div
    id="creditnote-pdf"
    className="w-[210mm] max-w-[210mm] min-h-[297mm] bg-white text-gray-800 p-10 mx-auto box-border flex flex-col page-break"
  >
    {children}
  </div>
);

const Header = () => (
  <div className="flex justify-between items-center border-b-4 border-blue-700 pb-4 mb-6">
    <img src={logo} alt="Aspire Next" className="h-14 w-auto object-contain" />
    <div className="text-right text-sm">
      <p className="font-bold">AspireNext Academy Private Limited</p>
      <p>CIN: U85500TS2024PTC190185</p>
      <p>HITEC City, Kondapur</p>
      <p>Hyderabad – 500084</p>
      <p className="text-blue-700">aspirenextace@gmail.com</p>
    </div>
  </div>
);

const Footer = () => (
  <div className="border-t mt-auto pt-2 text-xs text-gray-600 flex justify-between">
    <p>Western Aqua, 5th Floor, HITEC City, Kondapur, Hyderabad – 500084</p>
    <p>www.aspirenext.in</p>
  </div>
);

export const CreditNoteTemplate = ({
  creditNoteNumber = "N/A",
  creditDate = new Date().toLocaleDateString(),
  billTo = "N/A",
  subject = "N/A",
  items = [],
  totals = { subTotal: 0, discount: 0, total: 0, paid: 0, due: 0 },
  totalInWords = "",
}) => {
  const calculatedTotal =
    totals?.total !== undefined && totals?.total !== null
      ? totals.total
      : (totals?.subTotal || 0) - (totals?.discount || 0);

  const displayTotalInWords =
    totalInWords ||
    (calculatedTotal > 0 ? `${numberToWords(calculatedTotal)} Rupees Only` : "Zero Rupees Only");

  return (
    <PageWrapper>
      <Header />

      {/* Credit Info */}
      <div className="flex justify-between text-sm mb-6">
        <div>
          <p className="font-semibold">Credit Note</p>
          <p>
            <strong>Credit Note No:</strong> {creditNoteNumber}
          </p>
          <p>
            <strong>Credit Date:</strong> {creditDate}
          </p>
        </div>
        <div className="text-right">
          <p className="font-semibold">Bill To:</p>
          <p className="whitespace-pre-line">{billTo}</p>
        </div>
      </div>

      {/* Subject */}
      <div className="mb-6">
        <p>
          <strong>Subject:</strong> {subject}
        </p>
      </div>

      {/* Table */}
      <table className="w-full border border-gray-300 text-sm mb-6">
        <thead className="bg-blue-100">
          <tr>
            <th className="border px-2 py-2">#</th>
            <th className="border px-2 py-2 text-left">Item & Description</th>
            <th className="border px-2 py-2">Qty</th>
            <th className="border px-2 py-2">Rate</th>
            <th className="border px-2 py-2">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index}>
              <td className="border px-2 py-2 text-center">{index + 1}</td>
              <td className="border px-2 py-2">{item.description}</td>
              <td className="border px-2 py-2 text-center">{item.qty}</td>
              <td className="border px-2 py-2 text-right">
                ₹{(item.rate || 0).toLocaleString()}
              </td>
              <td className="border px-2 py-2 text-right">
                ₹{(item.amount || 0).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mb-6">
        <table className="text-sm w-1/3">
          <tbody>
            <tr>
              <td className="py-1">Sub Total</td>
              <td className="py-1 text-right">₹{totals.subTotal || 0}</td>
            </tr>
            <tr>
              <td className="py-1">Discount</td>
              <td className="py-1 text-right">₹{totals.discount || 0}</td>
            </tr>
            <tr className="font-semibold">
              <td className="py-1">Total</td>
              <td className="py-1 text-right">₹{totals.total || 0}</td>
            </tr>
            <tr>
              <td className="py-1">Paid</td>
              <td className="py-1 text-right">₹{totals.paid || 0}</td>
            </tr>
            <tr className="font-semibold">
              <td className="py-1">Due</td>
              <td className="py-1 text-right">₹{totals.due || 0}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Amount in words */}
      <p className="text-sm mb-10">
        <strong>Total In Words:</strong> {displayTotalInWords}
      </p>

      {/* Signature */}
      <div className="flex justify-end mt-12 mb-6">
        <div className="flex flex-col items-center text-center w-56">
          <img src={logo} alt="Aspire Next" className="h-10 w-auto mb-3" />
          <p className="font-semibold">Authorized Signature</p>
          <p className="text-sm text-gray-600 mt-6">
            ASPIRE NEXT ACADEMY PRIVATE LIMITED
          </p>
        </div>
      </div>

      <Footer />
    </PageWrapper>
  );
};
