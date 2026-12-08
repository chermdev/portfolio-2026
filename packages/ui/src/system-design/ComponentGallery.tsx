import { LocaleProvider, useTranslation } from '@portfolio/i18n/react';
import { translate, type Locale } from '@portfolio/i18n';
import { ArrowUpRight } from 'lucide-react';
import { es as spanishCalendar, enUS } from 'date-fns/locale';
import { useState } from 'react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { BarChart, Bar, XAxis } from 'recharts';
import * as Accordion from "@portfolio/ui/components/accordion";
import * as Alert from "@portfolio/ui/components/alert";
import * as AlertDialog from "@portfolio/ui/components/alert-dialog";
import * as AspectRatio from "@portfolio/ui/components/aspect-ratio";
import * as Attachment from "@portfolio/ui/components/attachment";
import * as Avatar from "@portfolio/ui/components/avatar";
import * as Badge from "@portfolio/ui/components/badge";
import * as Breadcrumb from "@portfolio/ui/components/breadcrumb";
import * as Bubble from "@portfolio/ui/components/bubble";
import * as Button from "@portfolio/ui/components/button";
import * as ButtonGroup from "@portfolio/ui/components/button-group";
import * as Calendar from "@portfolio/ui/components/calendar";
import * as Card from "@portfolio/ui/components/card";
import * as Carousel from "@portfolio/ui/components/carousel";
import * as Chart from "@portfolio/ui/components/chart";
import * as Checkbox from "@portfolio/ui/components/checkbox";
import * as Collapsible from "@portfolio/ui/components/collapsible";
import * as Combobox from "@portfolio/ui/components/combobox";
import * as Command from "@portfolio/ui/components/command";
import * as ContextMenu from "@portfolio/ui/components/context-menu";
import * as Dialog from "@portfolio/ui/components/dialog";
import * as Direction from "@portfolio/ui/components/direction";
import * as Drawer from "@portfolio/ui/components/drawer";
import * as DropdownMenu from "@portfolio/ui/components/dropdown-menu";
import * as Empty from "@portfolio/ui/components/empty";
import * as Field from "@portfolio/ui/components/field";
import * as Form from "@portfolio/ui/components/form";
import * as HoverCard from "@portfolio/ui/components/hover-card";
import * as Input from "@portfolio/ui/components/input";
import { NumberInput } from "@portfolio/ui/components/number-input";
import * as InputGroup from "@portfolio/ui/components/input-group";
import * as InputOtp from "@portfolio/ui/components/input-otp";
import * as Item from "@portfolio/ui/components/item";
import * as Kbd from "@portfolio/ui/components/kbd";
import * as Label from "@portfolio/ui/components/label";
import * as Marker from "@portfolio/ui/components/marker";
import * as Menubar from "@portfolio/ui/components/menubar";
import * as Message from "@portfolio/ui/components/message";
import * as MessageScroller from "@portfolio/ui/components/message-scroller";
import * as NativeSelect from "@portfolio/ui/components/native-select";
import * as NavigationMenu from "@portfolio/ui/components/navigation-menu";
import * as Pagination from "@portfolio/ui/components/pagination";
import * as Popover from "@portfolio/ui/components/popover";
import * as Progress from "@portfolio/ui/components/progress";
import * as RadioGroup from "@portfolio/ui/components/radio-group";
import * as Resizable from "@portfolio/ui/components/resizable";
import * as ScrollArea from "@portfolio/ui/components/scroll-area";
import * as Select from "@portfolio/ui/components/select";
import * as Separator from "@portfolio/ui/components/separator";
import * as Sheet from "@portfolio/ui/components/sheet";
import * as Sidebar from "@portfolio/ui/components/sidebar";
import * as Skeleton from "@portfolio/ui/components/skeleton";
import * as Slider from "@portfolio/ui/components/slider";
import * as Sortable from "@portfolio/ui/components/sortable";
import * as Sonner from "@portfolio/ui/components/sonner";
import * as Spinner from "@portfolio/ui/components/spinner";
import * as Switch from "@portfolio/ui/components/switch";
import * as Table from "@portfolio/ui/components/table";
import * as Tabs from "@portfolio/ui/components/tabs";
import * as Textarea from "@portfolio/ui/components/textarea";
import * as Toggle from "@portfolio/ui/components/toggle";
import * as ToggleGroup from "@portfolio/ui/components/toggle-group";
import * as Tooltip from "@portfolio/ui/components/tooltip";
export const componentNames = ["accordion", "alert", "alert-dialog", "aspect-ratio", "attachment", "avatar", "badge", "breadcrumb", "bubble", "button", "button-group", "calendar", "card", "carousel", "chart", "checkbox", "collapsible", "combobox", "command", "context-menu", "dialog", "direction", "drawer", "dropdown-menu", "empty", "field", "form", "hover-card", "input", "input-group", "input-otp", "item", "kbd", "label", "marker", "menubar", "message", "message-scroller", "native-select", "navigation-menu", "number-input", "pagination", "popover", "progress", "radio-group", "resizable", "scroll-area", "select", "separator", "sheet", "sidebar", "skeleton", "slider", "sortable", "sonner", "spinner", "switch", "table", "tabs", "textarea", "toggle", "toggle-group", "tooltip"];
/** Hold (touch) or drag a few pixels (mouse) to reorder; Space and the arrow keys work too. */
function SortableDemo() {
  const { t } = useTranslation();
  const [items, setItems] = useState(() => [t("Headphones"), t("Cookbook"), t("Christmas mug")].map((label, id) => ({ id: id + 1, label })));
  return <Sortable.Sortable value={items} getItemValue={item => item.id} getItemLabel={item => item.label} onValueChange={setItems}>
    <Sortable.SortableContent asChild><ul className="flex w-full max-w-sm flex-col gap-1">{items.map(item => <Sortable.SortableItem key={item.id} value={item.id} asHandle asChild className="flex touch-manipulation items-center gap-2 rounded-lg px-2 py-2 text-sm [-webkit-touch-callout:none] hover:bg-secondary/60 data-dragging:opacity-40"><li>{item.label}</li></Sortable.SortableItem>)}</ul></Sortable.SortableContent>
    <Sortable.SortableOverlay>{({ value }) => <div className="rounded-lg bg-background px-2 py-2 text-sm shadow-lg ring-1 ring-border">{items.find(item => item.id === value)?.label}</div>}</Sortable.SortableOverlay>
  </Sortable.Sortable>;
}

function Demo({ name }: { name: string }) {
  const { t, locale } = useTranslation();
  const [count, setCount] = useState(1);
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 8, 26));
  const [amount, setAmount] = useState('1234567.5');
  const form = useForm({ defaultValues: { name: '' } });
  switch (name) {
    case "accordion": return <Accordion.Accordion type="single" collapsible className="w-full"><Accordion.AccordionItem value="one"><Accordion.AccordionTrigger> {t("Where do styles belong?")} </Accordion.AccordionTrigger><Accordion.AccordionContent> {t("Shared tokens and components live in packages/ui. Pages compose them with Tailwind.")} </Accordion.AccordionContent></Accordion.AccordionItem></Accordion.Accordion>;
    case "alert": return <Alert.Alert><Alert.AlertTitle> {t("Your changes are local")} </Alert.AlertTitle><Alert.AlertDescription> {t("This is a component preview. No data is sent.")} </Alert.AlertDescription></Alert.Alert>;
    case "alert-dialog": return <AlertDialog.AlertDialog><AlertDialog.AlertDialogTrigger asChild><Button.Button variant="outline"> {t("Open confirmation")} </Button.Button></AlertDialog.AlertDialogTrigger><AlertDialog.AlertDialogContent><AlertDialog.AlertDialogHeader><AlertDialog.AlertDialogTitle> {t("Reset this example?")} </AlertDialog.AlertDialogTitle><AlertDialog.AlertDialogDescription> {t("This preview does not modify your data.")} </AlertDialog.AlertDialogDescription></AlertDialog.AlertDialogHeader><AlertDialog.AlertDialogFooter><AlertDialog.AlertDialogCancel> {t("Cancel")} </AlertDialog.AlertDialogCancel><AlertDialog.AlertDialogAction onClick={() => toast.success(t("Example reset"))}> {t("Reset example")} </AlertDialog.AlertDialogAction></AlertDialog.AlertDialogFooter></AlertDialog.AlertDialogContent></AlertDialog.AlertDialog>;
    case "aspect-ratio": return <div className="w-full max-w-sm"><AspectRatio.AspectRatio ratio={16 / 9}><img src="/sculpture.png" alt={t("Sculpture at a 16 to 9 ratio")} className="size-full rounded-xl bg-muted object-contain" /></AspectRatio.AspectRatio></div>;
    case "attachment": return <Attachment.Attachment><Attachment.AttachmentContent><Attachment.AttachmentTitle>payment-schedule.csv</Attachment.AttachmentTitle><Attachment.AttachmentDescription> {t("Example attachment · 12 payments")} </Attachment.AttachmentDescription></Attachment.AttachmentContent></Attachment.Attachment>;
    case "avatar": return <Avatar.Avatar><Avatar.AvatarFallback>ch</Avatar.AvatarFallback></Avatar.Avatar>;
    case "badge": return <div className="flex gap-3"><Badge.Badge> {t("Default")} </Badge.Badge><Badge.Badge variant="secondary"> {t("In progress")} </Badge.Badge><Badge.Badge variant="outline"> {t("Experiment")} </Badge.Badge></div>;
    case "breadcrumb": return <Breadcrumb.Breadcrumb><Breadcrumb.BreadcrumbList><Breadcrumb.BreadcrumbItem><Breadcrumb.BreadcrumbLink href="/"> {t("Home")} </Breadcrumb.BreadcrumbLink></Breadcrumb.BreadcrumbItem><Breadcrumb.BreadcrumbSeparator /><Breadcrumb.BreadcrumbItem><Breadcrumb.BreadcrumbPage> {t("Design system")} </Breadcrumb.BreadcrumbPage></Breadcrumb.BreadcrumbItem></Breadcrumb.BreadcrumbList></Breadcrumb.Breadcrumb>;
    case "bubble": return <Bubble.Bubble><Bubble.BubbleContent> {t("Something useful starts with a small idea.")} </Bubble.BubbleContent></Bubble.Bubble>;
    case "button": return <div className="flex flex-wrap gap-3"><Button.Button> {t("Primary action")} </Button.Button><Button.Button variant="outline"> {t("Secondary")} </Button.Button><Button.Button variant="ghost"> {t("Quiet action")} </Button.Button><Button.Button disabled> {t("Disabled")} </Button.Button></div>;
    case "button-group": return <ButtonGroup.ButtonGroup><Button.Button variant="outline" onClick={() => setCount(count-1)}>−</Button.Button><Button.Button variant="outline" static>{count}</Button.Button><Button.Button variant="outline" onClick={() => setCount(count+1)}>+</Button.Button></ButtonGroup.ButtonGroup>;
    case "calendar": return <Calendar.Calendar locale={locale === 'es' ? spanishCalendar : enUS} mode="single" selected={date} onSelect={setDate} defaultMonth={new Date(2026,8,1)} className="rounded-lg border" />;
    case "card": return <Card.Card className="w-full max-w-sm"><Card.CardHeader><Card.CardTitle> {t("Thoughtfully composed")} </Card.CardTitle><Card.CardDescription> {t("Header, content, and footer.")} </Card.CardDescription></Card.CardHeader><Card.CardContent><p> {t("One surface for one purpose.")} </p></Card.CardContent><Card.CardFooter><Button.Button variant="outline" onClick={() => toast(t("Preview action selected"))}> {t("Try an action")} </Button.Button></Card.CardFooter></Card.Card>;
    case "carousel": return <Carousel.Carousel className="mx-12 w-full max-w-xs"><Carousel.CarouselContent>{[t("Build"), t("Explore"), t("Learn")].map(word => <Carousel.CarouselItem key={word}><div className="flex h-40 items-center justify-center rounded-lg bg-secondary text-xl">{word}</div></Carousel.CarouselItem>)}</Carousel.CarouselContent><Carousel.CarouselPrevious /><Carousel.CarouselNext /></Carousel.Carousel>;
    case "chart": return <Chart.ChartContainer config={{ value: { label: t("Explorations"), color: "var(--chart-1)" } }} className="h-48 w-full"><BarChart data={[{name:t("Build"),value:30},{name:t("Explore"),value:55},{name:t("Learn"),value:42}]}><XAxis dataKey="name" /><Chart.ChartTooltip content={<Chart.ChartTooltipContent />} /><Bar dataKey="value" fill="var(--color-value)" radius={4} /></BarChart></Chart.ChartContainer>;
    case "checkbox": return <div className="flex items-center gap-3"><Checkbox.Checkbox id="gallery-check" /><Label.Label htmlFor="gallery-check"> {t("Include fee tax")} </Label.Label></div>;
    case "collapsible": return <Collapsible.Collapsible><Collapsible.CollapsibleTrigger asChild><Button.Button variant="outline"> {t("Show the details")} </Button.Button></Collapsible.CollapsibleTrigger><Collapsible.CollapsibleContent className="pt-4"> {t("The same tokens power every section.")} </Collapsible.CollapsibleContent></Collapsible.Collapsible>;
    case "combobox": return <Combobox.Combobox items={["Astro", "React", "Next.js"]}><Combobox.ComboboxInput placeholder="Choose a framework" aria-label={t("Framework")} /><Combobox.ComboboxContent><Combobox.ComboboxEmpty> {t("No framework found.")} </Combobox.ComboboxEmpty><Combobox.ComboboxList>{(item: string) => <Combobox.ComboboxItem key={item} value={item}>{item}</Combobox.ComboboxItem>}</Combobox.ComboboxList></Combobox.ComboboxContent></Combobox.Combobox>;
    case "command": return <Command.Command className="max-w-sm rounded-lg border"><Command.CommandInput placeholder="Find a page…" /><Command.CommandList><Command.CommandEmpty> {t("No matching pages.")} </Command.CommandEmpty><Command.CommandGroup heading="Explore"><Command.CommandItem onSelect={() => location.assign("/tools")}> {t("Tools")} </Command.CommandItem><Command.CommandItem onSelect={() => location.assign("/projects")}> {t("Projects")} </Command.CommandItem></Command.CommandGroup></Command.CommandList></Command.Command>;
    case "context-menu": return <ContextMenu.ContextMenu><ContextMenu.ContextMenuTrigger className="rounded-xl border border-dashed p-10"> {t("Right-click here")} </ContextMenu.ContextMenuTrigger><ContextMenu.ContextMenuContent><ContextMenu.ContextMenuGroup><ContextMenu.ContextMenuItem onSelect={() => toast(t("Preview selected"))}> {t("Preview action")} </ContextMenu.ContextMenuItem></ContextMenu.ContextMenuGroup></ContextMenu.ContextMenuContent></ContextMenu.ContextMenu>;
    case "dialog": return <Dialog.Dialog><Dialog.DialogTrigger asChild><Button.Button variant="outline"> {t("Open dialog")} </Button.Button></Dialog.DialogTrigger><Dialog.DialogContent><Dialog.DialogHeader><Dialog.DialogTitle> {t("A moment of focus")} </Dialog.DialogTitle><Dialog.DialogDescription> {t("Press Escape or use the close button to return.")} </Dialog.DialogDescription></Dialog.DialogHeader></Dialog.DialogContent></Dialog.Dialog>;
    case "direction": return <Direction.DirectionProvider dir="rtl"><div dir="rtl" className="rounded-lg border p-5"> {t("A layout can follow the reading direction.")} </div></Direction.DirectionProvider>;
    case "drawer": return <Drawer.Drawer><Drawer.DrawerTrigger asChild><Button.Button variant="outline"> {t("Open drawer")} </Button.Button></Drawer.DrawerTrigger><Drawer.DrawerContent><Drawer.DrawerHeader><Drawer.DrawerTitle> {t("A little more detail")} </Drawer.DrawerTitle><Drawer.DrawerDescription> {t("Drag down or close to return.")} </Drawer.DrawerDescription></Drawer.DrawerHeader><Drawer.DrawerFooter><Drawer.DrawerClose asChild><Button.Button variant="outline"> {t("Close")} </Button.Button></Drawer.DrawerClose></Drawer.DrawerFooter></Drawer.DrawerContent></Drawer.Drawer>;
    case "dropdown-menu": return <DropdownMenu.DropdownMenu><DropdownMenu.DropdownMenuTrigger asChild><Button.Button variant="outline"> {t("Open menu")} </Button.Button></DropdownMenu.DropdownMenuTrigger><DropdownMenu.DropdownMenuContent><DropdownMenu.DropdownMenuGroup><DropdownMenu.DropdownMenuItem onSelect={() => toast(t("Copied example"))}> {t("Copy example")} </DropdownMenu.DropdownMenuItem><DropdownMenu.DropdownMenuItem disabled> {t("Unavailable action")} </DropdownMenu.DropdownMenuItem></DropdownMenu.DropdownMenuGroup></DropdownMenu.DropdownMenuContent></DropdownMenu.DropdownMenu>;
    case "empty": return <Empty.Empty><Empty.EmptyHeader><Empty.EmptyTitle> {t("Room for the next idea")} </Empty.EmptyTitle><Empty.EmptyDescription> {t("Your next experiment starts here.")} </Empty.EmptyDescription></Empty.EmptyHeader></Empty.Empty>;
    case "field": return <Field.FieldGroup><Field.Field><Field.FieldLabel htmlFor="gallery-field"> {t("Project name")} </Field.FieldLabel><Input.Input id="gallery-field" placeholder="A useful experiment" /><Field.FieldDescription> {t("Keep it short and memorable.")} </Field.FieldDescription></Field.Field></Field.FieldGroup>;
    case "form": return <Form.Form {...form}><form onSubmit={form.handleSubmit(() => toast.success(t("Example validated")))} className="flex w-full flex-col gap-4"><Form.FormField control={form.control} name="name" rules={{required:t("Enter a name")}} render={({field}) => <Form.FormItem><Form.FormLabel> {t("Name")} </Form.FormLabel><Form.FormControl><Input.Input {...field} /></Form.FormControl><Form.FormMessage /></Form.FormItem>} /><Button.Button type="submit"> {t("Validate example")} </Button.Button></form></Form.Form>;
    case "hover-card": return <HoverCard.HoverCard><HoverCard.HoverCardTrigger asChild><a href="https://github.com/chermdev" className="text-link"> {t("Hover over chermdev")} </a></HoverCard.HoverCardTrigger><HoverCard.HoverCardContent> {t("A developer’s corner of the internet.")} </HoverCard.HoverCardContent></HoverCard.HoverCard>;
    case "input": return <div className="flex w-full flex-col gap-4"><Label.Label htmlFor="gallery-input"> {t("Amount")} </Label.Label><Input.Input id="gallery-input" placeholder="1000.00" /><Input.Input aria-label={t("Invalid example")} aria-invalid placeholder="Invalid state" /><Input.Input aria-label={t("Disabled example")} disabled placeholder="Disabled state" /></div>;
    case "input-group": return <InputGroup.InputGroup><InputGroup.InputGroupAddon>$</InputGroup.InputGroupAddon><InputGroup.InputGroupInput aria-label={t("Amount in MXN")} placeholder="0.00" /><InputGroup.InputGroupAddon align="inline-end">MXN</InputGroup.InputGroupAddon></InputGroup.InputGroup>;
    case "input-otp": return <InputOtp.InputOTP maxLength={6} aria-label={t("Example verification code")}><InputOtp.InputOTPGroup>{[0,1,2,3,4,5].map(index => <InputOtp.InputOTPSlot key={index} index={index} />)}</InputOtp.InputOTPGroup></InputOtp.InputOTP>;
    case "item": return <Item.Item variant="outline"><Item.ItemContent><Item.ItemTitle> {t("Stripe fee calculator")} </Item.ItemTitle><Item.ItemDescription> {t("MXN and USD, both directions.")} </Item.ItemDescription></Item.ItemContent><Item.ItemActions><Button.Button asChild variant="outline"><a href="/tools/stripe-calculator"> {t("Open")} </a></Button.Button></Item.ItemActions></Item.Item>;
    case "kbd": return <Kbd.KbdGroup><Kbd.Kbd>⌘</Kbd.Kbd><Kbd.Kbd>K</Kbd.Kbd></Kbd.KbdGroup>;
    case "label": return <Label.Label htmlFor="label-preview"> {t("A clear label")} <Input.Input id="label-preview" placeholder="Associated input" /></Label.Label>;
    case "marker": return <Marker.Marker><Marker.MarkerContent> {t("Today’s exploration")} </Marker.MarkerContent></Marker.Marker>;
    case "menubar": return <Menubar.Menubar><Menubar.MenubarMenu><Menubar.MenubarTrigger> {t("Project")} </Menubar.MenubarTrigger><Menubar.MenubarContent><Menubar.MenubarItem onSelect={() => toast(t("New example"))}> {t("New example")} </Menubar.MenubarItem></Menubar.MenubarContent></Menubar.MenubarMenu></Menubar.Menubar>;
    case "message": return <Message.Message><Message.MessageContent><Message.MessageHeader>chermdev</Message.MessageHeader><Bubble.Bubble><Bubble.BubbleContent> {t("Build something worth using.")} </Bubble.BubbleContent></Bubble.Bubble><Message.MessageFooter> {t("Just now")} </Message.MessageFooter></Message.MessageContent></Message.Message>;
    case "message-scroller": return <div className="h-64 w-full"><MessageScroller.MessageScrollerProvider><MessageScroller.MessageScroller><MessageScroller.MessageScrollerViewport><MessageScroller.MessageScrollerContent>{Array.from({length:8},(_,i)=><MessageScroller.MessageScrollerItem key={i}><Message.Message><Message.MessageContent><Bubble.Bubble><Bubble.BubbleContent> {t("Exploration")} {i+1}</Bubble.BubbleContent></Bubble.Bubble></Message.MessageContent></Message.Message></MessageScroller.MessageScrollerItem>)}</MessageScroller.MessageScrollerContent></MessageScroller.MessageScrollerViewport><MessageScroller.MessageScrollerButton /></MessageScroller.MessageScroller></MessageScroller.MessageScrollerProvider></div>;
    case "number-input": return <div className="flex w-full flex-col gap-2"><Label.Label htmlFor="gallery-number"> {t("Amount")} </Label.Label><NumberInput id="gallery-number" value={amount} onValueChange={setAmount} /><p className="meta">value = "{amount}"</p></div>;
    case "native-select": return <NativeSelect.NativeSelect aria-label={t("Currency example")}><NativeSelect.NativeSelectOption>MXN</NativeSelect.NativeSelectOption><NativeSelect.NativeSelectOption>USD</NativeSelect.NativeSelectOption></NativeSelect.NativeSelect>;
    case "navigation-menu": return <NavigationMenu.NavigationMenu><NavigationMenu.NavigationMenuList><NavigationMenu.NavigationMenuItem><NavigationMenu.NavigationMenuLink href="/tools" className={NavigationMenu.navigationMenuTriggerStyle()}> {t("Tools")} </NavigationMenu.NavigationMenuLink></NavigationMenu.NavigationMenuItem><NavigationMenu.NavigationMenuItem><NavigationMenu.NavigationMenuLink href="/projects" className={NavigationMenu.navigationMenuTriggerStyle()}> {t("Projects")} </NavigationMenu.NavigationMenuLink></NavigationMenu.NavigationMenuItem></NavigationMenu.NavigationMenuList></NavigationMenu.NavigationMenu>;
    case "pagination": return <Pagination.Pagination><Pagination.PaginationContent><Pagination.PaginationItem><Pagination.PaginationPrevious href="#component-preview" onClick={() => setCount(Math.max(1,count-1))} /></Pagination.PaginationItem><Pagination.PaginationItem><Pagination.PaginationLink href="#component-preview" isActive>{count}</Pagination.PaginationLink></Pagination.PaginationItem><Pagination.PaginationItem><Pagination.PaginationNext href="#component-preview" onClick={() => setCount(count+1)} /></Pagination.PaginationItem></Pagination.PaginationContent></Pagination.Pagination>;
    case "popover": return <Popover.Popover><Popover.PopoverTrigger asChild><Button.Button variant="outline"> {t("Open popover")} </Button.Button></Popover.PopoverTrigger><Popover.PopoverContent><p className="text-sm"> {t("A small piece of context, close to its trigger.")} </p></Popover.PopoverContent></Popover.Popover>;
    case "progress": return <div className="w-full"><Label.Label> {t("Example progress: 65%")} </Label.Label><Progress.Progress value={65} className="mt-4" aria-label={t("Example progress")} /></div>;
    case "radio-group": return <RadioGroup.RadioGroup defaultValue="mxn"><div className="flex gap-3"><RadioGroup.RadioGroupItem value="mxn" id="radio-mxn" /><Label.Label htmlFor="radio-mxn">MXN</Label.Label></div><div className="flex gap-3"><RadioGroup.RadioGroupItem value="usd" id="radio-usd" /><Label.Label htmlFor="radio-usd">USD</Label.Label></div></RadioGroup.RadioGroup>;
    case "resizable": return <Resizable.ResizablePanelGroup orientation="horizontal" className="min-h-40 rounded-lg border"><Resizable.ResizablePanel defaultSize="50%"><div className="p-6"> {t("Workspace")} </div></Resizable.ResizablePanel><Resizable.ResizableHandle withHandle /><Resizable.ResizablePanel defaultSize="50%"><div className="p-6"> {t("Preview")} </div></Resizable.ResizablePanel></Resizable.ResizablePanelGroup>;
    case "scroll-area": return <ScrollArea.ScrollArea className="h-48 w-full rounded-lg border p-4">{Array.from({length:20},(_,i)=><p key={i} className="py-3"> {t("Experiment")} {i+1}</p>)}</ScrollArea.ScrollArea>;
    case "select": return <Select.Select defaultValue="MXN"><Select.SelectTrigger aria-label={t("Currency")}><Select.SelectValue /></Select.SelectTrigger><Select.SelectContent><Select.SelectGroup><Select.SelectItem value="MXN"> {t("Mexican peso")} </Select.SelectItem><Select.SelectItem value="USD"> {t("US dollar")} </Select.SelectItem></Select.SelectGroup></Select.SelectContent></Select.Select>;
    case "separator": return <div className="w-full"><p> {t("One idea")} </p><Separator.Separator className="my-5" /><p> {t("Another idea")} </p></div>;
    case "sheet": return <Sheet.Sheet><Sheet.SheetTrigger asChild><Button.Button variant="outline"> {t("Open sheet")} </Button.Button></Sheet.SheetTrigger><Sheet.SheetContent><Sheet.SheetHeader><Sheet.SheetTitle> {t("Explore a little further")} </Sheet.SheetTitle><Sheet.SheetDescription> {t("A side panel for related content.")} </Sheet.SheetDescription></Sheet.SheetHeader></Sheet.SheetContent></Sheet.Sheet>;
    case "sidebar": return <div className="relative h-64 w-full overflow-hidden rounded-xl border"><Sidebar.SidebarProvider className="min-h-0"><Sidebar.Sidebar collapsible="none"><Sidebar.SidebarContent><Sidebar.SidebarGroup><Sidebar.SidebarGroupLabel> {t("Explore")} </Sidebar.SidebarGroupLabel><Sidebar.SidebarMenu><Sidebar.SidebarMenuItem><Sidebar.SidebarMenuButton asChild><a href="/tools"> {t("Tools")} </a></Sidebar.SidebarMenuButton></Sidebar.SidebarMenuItem></Sidebar.SidebarMenu></Sidebar.SidebarGroup></Sidebar.SidebarContent></Sidebar.Sidebar></Sidebar.SidebarProvider></div>;
    case "skeleton": return <div className="flex w-full items-center gap-4"><Skeleton.Skeleton className="size-12 rounded-full" /><div className="flex flex-1 flex-col gap-3"><Skeleton.Skeleton className="h-4 w-3/4" /><Skeleton.Skeleton className="h-4 w-1/2" /></div></div>;
    case "slider": return <Slider.Slider defaultValue={[20]} min={10} max={95} step={5} aria-label={t("Down payment example")} />;
    case "sortable": return <SortableDemo />;
    case "sonner": return <Button.Button onClick={() => toast.success(t("Example saved"), {description:t("A clear, quiet confirmation.")})}> {t("Show toast")} </Button.Button>;
    case "spinner": return <div className="flex items-center gap-3"><Spinner.Spinner /><span> {t("Loading example…")} </span></div>;
    case "switch": return <div className="flex items-center gap-3"><Switch.Switch id="gallery-switch" /><Label.Label htmlFor="gallery-switch"> {t("Include international fees")} </Label.Label></div>;
    case "table": return <Table.Table><Table.TableHeader><Table.TableRow><Table.TableHead> {t("Currency")} </Table.TableHead><Table.TableHead> {t("Amount")} </Table.TableHead></Table.TableRow></Table.TableHeader><Table.TableBody><Table.TableRow><Table.TableCell>MXN</Table.TableCell><Table.TableCell>1,000.00</Table.TableCell></Table.TableRow></Table.TableBody></Table.Table>;
    case "tabs": return <Tabs.Tabs defaultValue="preview" className="w-full"><Tabs.TabsList><Tabs.TabsTrigger value="preview"> {t("Preview")} </Tabs.TabsTrigger><Tabs.TabsTrigger value="details"> {t("Details")} </Tabs.TabsTrigger></Tabs.TabsList><Tabs.TabsContent value="preview"> {t("The component in its default state.")} </Tabs.TabsContent><Tabs.TabsContent value="details"> {t("Shared tokens keep this consistent.")} </Tabs.TabsContent></Tabs.Tabs>;
    case "textarea": return <div className="w-full"><Label.Label htmlFor="gallery-notes"> {t("Notes")} </Label.Label><Textarea.Textarea id="gallery-notes" className="mt-3" placeholder="What are you exploring?" /></div>;
    case "toggle": return <Toggle.Toggle aria-label={t("Toggle emphasis")}> {t("Emphasis")} </Toggle.Toggle>;
    case "toggle-group": return <ToggleGroup.ToggleGroup type="single" defaultValue="mxn" variant="outline" aria-label={t("Currency")}><ToggleGroup.ToggleGroupItem value="mxn">MXN</ToggleGroup.ToggleGroupItem><ToggleGroup.ToggleGroupItem value="usd">USD</ToggleGroup.ToggleGroupItem></ToggleGroup.ToggleGroup>;
    case "tooltip": return <Tooltip.Tooltip><Tooltip.TooltipTrigger asChild><Button.Button variant="outline"> {t("Hover or focus me")} </Button.Button></Tooltip.TooltipTrigger><Tooltip.TooltipContent> {t("A little useful context.")} </Tooltip.TooltipContent></Tooltip.Tooltip>;
    default: return null;
  }
}
export default function ComponentGallery({ locale = 'en' }: { locale?: Locale }) {
  const t = (text: string) => translate(text, locale);
  const [selected, setSelected] = useState('button');
  const [query, setQuery] = useState('');
  return <LocaleProvider locale={locale}><Tooltip.TooltipProvider><Sonner.Toaster /><div className="grid gap-8 md:grid-cols-4">
    <aside className="flex flex-col gap-4"><Label.Label htmlFor="component-search">{t("Find a component")}</Label.Label><Input.Input id="component-search" placeholder={t("Search components…")} value={query} onChange={event => setQuery(event.target.value)} /><ScrollArea.ScrollArea className="h-96 rounded-xl border p-2"><div className="flex flex-col gap-1">{componentNames.filter(name => name.includes(query.toLowerCase())).map(name => <Button.Button key={name} variant={name===selected?'secondary':'ghost'} className="justify-start" static onClick={() => setSelected(name)} aria-pressed={name===selected}>{name}</Button.Button>)}</div></ScrollArea.ScrollArea><p className="text-xs leading-6 text-muted-foreground">{componentNames.length} {t("installed components. Questionnaire is unavailable in the upstream registry for this style.")}</p></aside>
    <section id="component-preview" className="min-w-0 md:col-span-3"><div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h2 className="subheading">{selected}</h2><a className="text-link" href={selected === 'sortable' ? 'https://diceui.com/docs/components/sortable' : `https://ui.shadcn.com/docs/components/radix/${selected}`}>{t("Component documentation")} <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.5} /></a></div><div className="flex min-h-80 items-center justify-center rounded-2xl border bg-card p-6 sm:p-10"><Demo key={selected} name={selected} /></div><p className="mt-5 text-sm leading-7 text-muted-foreground">{t("Try hover, focus, keyboard, and open states. Use the site theme switch to inspect both palettes. Import from")} <code>@portfolio/ui/components/{selected}</code>.</p></section>
  </div></Tooltip.TooltipProvider></LocaleProvider>;
}
