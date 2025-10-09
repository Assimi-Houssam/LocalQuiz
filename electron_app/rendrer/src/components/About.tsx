export default function About({ cancel }: { cancel: () => void }) {
  return (
    <div
      onClick={cancel}
      className="fixed inset-0 flex items-center justify-center z-70 "
    >
      <div
        className="bg-white p-6 rounded shadow-lg max-w-lg w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold mb-4">About LocalQuiz</h2>
        <p className="mb-4">
          This application serves as a local quiz management system for internal use, allowing users to create, manage, and participate in quizzes seamlessly.
          the collected data is securely stored in a remote database.
        </p>

        <h2 className="text-2xl font-bold mb-4">Acknowledgements</h2>
        <p className="mb-4">
          special thanks to SST department at Sonasid for their support and
          encouragement.
        </p>

        <h2 className="text-2xl font-bold mb-4">Contact</h2>
        <p className="mb-4">
          Visit my <a href="https://www.linkedin.com/in/houssam-assimi-a3a143302/" target="_blank" rel="noopener noreferrer" className="underline text-blue-600">LinkedIn</a> for more information.
          © 2025 Houssam Assimi All rights reserved. 
          <p>email: assimihousssam@gmail.com</p>
        </p>

        <div className="mt-4 text-right">
          <button
            onClick={cancel}
            className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
