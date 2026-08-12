import React from "react";
import { Lock } from "lucide-react";

const NoAccess = () => {
  return (
    <div className="flex flex-col items-center justify-center h-full">
      <Lock className="w-16 h-16 text-gray-400 mb-4" />
      <h2 className="text-2xl font-semibold text-gray-700 mb-2">
        No Access
      </h2>
      <p className="text-gray-500">
        You do not have any permissions assigned to your account.
      </p>
      <p className="text-gray-500">
        Please contact a supreme admin to get access.
      </p>
    </div>
  );
};

export default NoAccess;