import 'bootstrap/dist/css/bootstrap.min.css';
import { useState, useEffect } from "react";
import {
  auth,
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  db,
} from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
} from "firebase/firestore";
function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [newTodo, setNewTodo] = useState("");
  const [todos, setTodos] = useState([]);
  const [editingTodo, setEditingTodo] = useState(null);
  const [editText, setEditText] = useState("");

  // Track auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) fetchTodos(currentUser.uid);
    });
    return () => unsubscribe();
  }, []);
  // Fetch todos
  const fetchTodos = async (uid) => {
    const q = query(collection(db, "todos"), where("userId", "==", uid));
    const snapshot = await getDocs(q);
    setTodos(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
  };
  // Add todo
  const addTodo = async () => {
    if (!newTodo.trim() || !user) return;
    await addDoc(collection(db, "todos"), {
      text: newTodo,
      userId: user.uid,
    });
    setNewTodo("");
    fetchTodos(user.uid);
  };
  // Save update
  const saveUpdate = async () => {
    if (!editText.trim() || !editingTodo) return;
    const ref = doc(db, "todos", editingTodo.id);
    await updateDoc(ref, { text: editText });
    setEditingTodo(null);
    setEditText("");
    fetchTodos(user.uid);
  };
  // Delete todo
  const deleteTodo = async (id) => {
    const ref = doc(db, "todos", id);
    await deleteDoc(ref);
    fetchTodos(user.uid);
  };
  // Handle login
  const handleLogin = async () => {
    setError("");
    try {
      if (!email || !password) {
        setError("Email and password are required.");
        return;
      }
      await loginWithEmail(email, password);
    } catch (err) {
      switch (err.code) {
        case "auth/invalid-email":
          setError("Invalid email format.");
          break;
        case "auth/user-not-found":
          setError("No account found with this email.");
          break;
        case "auth/wrong-password":
          setError("Incorrect password. Try again.");
          break;
        default:
          setError("Login failed. Please try again.");
      }
    }
  };
  // Handle register
  const handleRegister = async () => {
    setError("");
    try {
      if (!email || !password) {
        setError("Email and password are required.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
      await registerWithEmail(email, password);
    } catch (err) {
      switch (err.code) {
        case "auth/email-already-in-use":
          setError("This email is already registered.");
          break;
        case "auth/invalid-email":
          setError("Invalid email format.");
          break;
        case "auth/weak-password":
          setError("Password is too weak.");
          break;
        default:
          setError("Registration failed. Please try again.");
      }
    }
  };
  const handleGoogleLogin = async () => {
    setError("");
    try {
      await loginWithGoogle();
    } catch {
      setError("Google login failed.");
    }
  };
  const handleLogout = async () => {
    await signOut(auth);
  };
  return (
    <div className="container py-5">
      {user ? (
        <div>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <p>Welcome {user.displayName} - {user.email}</p>
           <img src={user.photoURL} alt="" />
            <button className="btn btn-outline-danger" onClick={handleLogout}>
              Logout
            </button>
          </div>
          {/* Todo Input */}
          <div className="input-group mb-3">
            <input
              type="text"
              className="form-control"
              placeholder="Enter a todo"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
            />
            <button className="btn btn-primary" onClick={addTodo}>
              Add
            </button>
          </div>
          {/* Todo List */}
          <ul className="list-group">
            {todos.map((todo) => (
              <li
                key={todo.id}
                className="list-group-item d-flex justify-content-between align-items-center"
              >
                {todo.text}
                <div>
                  <button
                    className="btn btn-sm btn-outline-warning me-2"
                    onClick={() => {
                      setEditingTodo(todo);
                      setEditText(todo.text);
                    }}
                  >
                    ✏️
                  </button>
                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => deleteTodo(todo.id)}
                  >
                    ❌
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {/* Edit Modal */}
          {editingTodo && (
            <div
              className="modal d-block"
              tabIndex="-1"
              style={{ background: "rgba(0,0,0,0.5)" }}
            >
              <div className="modal-dialog">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">Edit Todo</h5>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => setEditingTodo(null)}
                    ></button>
                  </div>
                  <div className="modal-body">
                    <input
                      type="text"
                      className="form-control"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                    />
                  </div>
                  <div className="modal-footer">
                    <button
                      className="btn btn-secondary"
                      onClick={() => setEditingTodo(null)}
                    >
                      Cancel
                    </button>
                    <button className="btn btn-success" onClick={saveUpdate}>
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card p-4 mx-auto" style={{ maxWidth: "400px" }}>
          <h3 className="text-center mb-3">Login or Register</h3>
          {error && <div className="alert alert-danger">{error}</div>}
          <input
            type="email"
            className="form-control mb-2"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            className="form-control mb-3"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn btn-primary w-100 mb-2" onClick={handleLogin}>
            Login
          </button>
          <button
            className="btn btn-outline-primary w-100 mb-3"
            onClick={handleRegister}
          >
            Register
          </button>
          <hr />
          <button
            className="btn btn-danger w-100"
            onClick={handleGoogleLogin}
          >
            Login with Google
          </button>
        </div>
      )}
    </div>
  );
}
export default App;
