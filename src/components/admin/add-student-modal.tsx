"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { createStudentSchema, type CreateStudentInput } from "@/lib/validation/schemas";
import { useSubmit } from "./use-submit";

interface AddStudentModalProps {
  onClose: () => void;
  onSubmit: (input: CreateStudentInput) => Promise<void>;
}

export default function AddStudentModal({ onClose, onSubmit }: AddStudentModalProps) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const { error, setError, isBusy, run, close } = useSubmit(onClose);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = createStudentSchema.safeParse({ email, full_name: name });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    void run(() => onSubmit(parsed.data));
  }

  return (
    <Modal isOpen title="Autorizar aluno" onClose={close}>
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <Input
          type="email"
          label="E-mail do aluno"
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          label="Nome (opcional)"
          maxLength={255}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-600">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" isLoading={isBusy}>
            Autorizar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
