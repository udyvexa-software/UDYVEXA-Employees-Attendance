import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import mario from "../../../assets/lottiefiles/supermario.lottie";

const GlobalLoader = ({ visible }) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 bg-white/70 backdrop-blur-sm flex flex-col items-center justify-center z-[9999]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* <motion.div
            className="relative w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{
              repeat: Infinity,
              duration: 0.8,
              ease: "easeInOut",
            }}
          ></motion.div> */}
          <DotLottieReact
            className="h-100 w-200"
            speed={0.5}
            src={mario}
            loop
            autoplay
          />
          <motion.p
            className="text-indigo-700 font-semibold text-lg"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            Loading your dashboard...
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GlobalLoader;
