import React from "react";
import FaceExpression from "../../Expression/components/faceExpression.jsx";
import Player from "../components/Player";
import { useSong } from "../hooks/useSong";

const Home = () => {
  const { handleGetSong } = useSong();

  return (
    <>
      {/* // Home.jsx mein ye change karo */}
    <FaceExpression
    onClick={(expression) => { 
        // Agar expression valid hai tabhi call karo
        if (expression && expression !== "Detecting...") {
            handleGetSong({ mood: expression.toLowerCase() });
        }
    }}
/>
<Player/>
    </>
  );
};

export default Home;
