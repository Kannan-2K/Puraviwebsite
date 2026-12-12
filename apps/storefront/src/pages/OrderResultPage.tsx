import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function OrderSuccessPage() {
  const { orderNumber } = useParams();
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-acid" />
      <h1 className="mt-4 font-display text-3xl font-bold uppercase">Order Confirmed</h1>
      <p className="mt-2 text-sm text-muted">
        Order <span className="font-bold text-ink">{orderNumber}</span> has been placed. A
        confirmation email is on its way.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/account">
          <Button variant="secondary">Track Order</Button>
        </Link>
        <Link to="/store">
          <Button>Keep Shopping</Button>
        </Link>
      </div>
    </div>
  );
}

export function OrderFailurePage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <XCircle className="mx-auto h-14 w-14 text-danger" />
      <h1 className="mt-4 font-display text-3xl font-bold uppercase">Payment Incomplete</h1>
      <p className="mt-2 text-sm text-muted">
        Your payment was cancelled or failed. Your bag items are still saved.
      </p>
      <Link to="/checkout" className="mt-6 inline-block">
        <Button>Retry Checkout</Button>
      </Link>
    </div>
  );
}
