import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AddTransaction from "./pages/AddTransaction";
import GroupDetail from "./pages/GroupDetail";
import GroupList from "./pages/GroupList";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<GroupList />} />
        <Route path="/groups/:groupId" element={<GroupDetail />} />
        <Route path="/groups/:groupId/add-transaction" element={<AddTransaction />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
