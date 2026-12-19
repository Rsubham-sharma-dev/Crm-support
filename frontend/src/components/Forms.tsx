import { useState } from 'react';
import { Customer } from '../types';

// Two small forms: create a ticket, and add a customer.
// Each keeps its field values in useState and calls a prop
// function on submit. The parent (App) does the API call.

interface NewTicketProps {
  customers: Customer[];
  onCreate: (body: {
    customer_id: number;
    title: string;
    description: string;
    priority: string;
  }) => void;
}

export function NewTicketForm({ customers, onCreate }: NewTicketProps) {
  const [customerId, setCustomerId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');

  function handleSubmit() {
    if (!customerId || !title.trim() || !description.trim()) return;
    onCreate({
      customer_id: Number(customerId),
      title,
      description,
      priority,
    });
    setTitle('');
    setDescription('');
  }

  return (
    <div className="form-card">
      <h3>New ticket</h3>
      <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
        <option value="">Select customer</option>
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.name} {customer.company ? `(${customer.company})` : ''}
          </option>
        ))}
      </select>
      <input
        placeholder="Title, e.g. Cannot reset password"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        placeholder="Describe the issue..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
      />
      <select value={priority} onChange={(e) => setPriority(e.target.value)}>
        <option value="low">Low priority</option>
        <option value="medium">Medium priority</option>
        <option value="high">High priority</option>
        <option value="urgent">Urgent priority</option>
      </select>
      <button className="primary" onClick={handleSubmit}>
        Create ticket
      </button>
    </div>
  );
}

interface NewCustomerProps {
  onCreate: (body: { name: string; email: string; company?: string }) => void;
}

export function NewCustomerForm({ onCreate }: NewCustomerProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');

  function handleSubmit() {
    if (!name.trim() || !email.trim()) return;
    onCreate({ name, email, company: company || undefined });
    setName('');
    setEmail('');
    setCompany('');
  }

  return (
    <div className="form-card">
      <h3>Add customer</h3>
      <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        placeholder="Company (optional)"
        value={company}
        onChange={(e) => setCompany(e.target.value)}
      />
      <button className="primary" onClick={handleSubmit}>
        Add customer
      </button>
    </div>
  );
}
