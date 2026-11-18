import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCurrentUser } from "../util/util";

const Home = () => {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    fetchCurrentUser().then((user) => setLoggedIn(user !== null));
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-2xl text-center">
        <h1 className="text-3xl font-bold mb-4">5 for $20</h1>
        <p className="mb-6 text-gray-700">
          You and a friend each get $20. Players are revealed one at a time and
          you bid against each other until you both have a team of 5. Then
          our model decides who wins, showing you a simulated game.
        </p>
        {loggedIn ? (
          <p className="text-gray-500">Draft rooms are coming soon.</p>
        ) : (
          <div className="flex justify-center space-x-4">
            <Link
              to="/login"
              className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2 rounded transition"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="bg-green-500 hover:bg-green-600 text-white font-semibold px-6 py-2 rounded transition"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;