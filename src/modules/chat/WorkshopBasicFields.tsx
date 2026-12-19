import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { pickFolder } from "@/lib/dialog";

type WorkshopBasicFieldsProps = {
  name: string;
  path: string;
  onNameChange: (value: string) => void;
  onPathChange: (value: string) => void;
};

export function WorkshopBasicFields({
  name,
  path,
  onNameChange,
  onPathChange,
}: WorkshopBasicFieldsProps) {
  return (
    <FieldGroup className="gap-3">
      <Field>
        <FieldLabel htmlFor="workshop-name">Nama</FieldLabel>
        <Input
          id="workshop-name"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="opencode-todo"
          autoFocus
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="workshop-path">Folder</FieldLabel>
        <div className="flex gap-2">
          <Input
            id="workshop-path"
            value={path}
            onChange={(e) => onPathChange(e.target.value)}
            placeholder="D:\laragon\www\opencode-todo"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              void pickFolder("Pilih folder workspace").then(
                (picked) => picked && onPathChange(picked),
              )
            }
          >
            Pilih…
          </Button>
        </div>
        <FieldDescription>Folder harus sudah ada.</FieldDescription>
      </Field>
    </FieldGroup>
  );
}
