import { Route, Switch } from "wouter";
import Protected from "./_core/Protected";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Buy from "./pages/Buy";
import Sell from "./pages/Sell";
import Orders from "./pages/Orders";
import My from "./pages/My";
import Admin from "./pages/Admin";

// Agent wires business routes here (wouter).
export default function App() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Login} />
      <Route path="/">
        <Protected>
          <Home />
        </Protected>
      </Route>
      <Route path="/buy">
        <Protected>
          <Buy />
        </Protected>
      </Route>
      <Route path="/sell">
        <Protected>
          <Sell />
        </Protected>
      </Route>
      <Route path="/orders">
        <Protected>
          <Orders />
        </Protected>
      </Route>
      <Route path="/my">
        <Protected>
          <My />
        </Protected>
      </Route>
      <Route path="/admin">
        <Protected>
          <Admin />
        </Protected>
      </Route>
      <Route>{() => <div className="p-8">Not found</div>}</Route>
    </Switch>
  );
}
