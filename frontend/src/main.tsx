import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AddTransaction from "./pages/AddTransaction";
import EditGroup from "./pages/EditGroup";
import EditTransaction from "./pages/EditTransaction";
import EditUser from "./pages/EditUser";
import GroupDetail from "./pages/GroupDetail";
import GroupList from "./pages/GroupList";
import TransactionDetail from "./pages/TransactionDetail";
import UserDetail from "./pages/UserDetail";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<GroupList />} />
        <Route path="/users/:userId" element={<UserDetail />} />
        <Route path="/users/:userId/edit" element={<EditUser />} />
        <Route path="/groups/:groupId" element={<GroupDetail />} />
        <Route path="/groups/:groupId/edit" element={<EditGroup />} />
        <Route path="/groups/:groupId/add-transaction" element={<AddTransaction />} />
        <Route path="/groups/:groupId/transactions/:txId" element={<TransactionDetail />} />
        <Route path="/groups/:groupId/edit-transaction/:txId" element={<EditTransaction />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
