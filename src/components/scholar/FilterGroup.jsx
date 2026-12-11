export default function FilterGroup({ title, children }) {
    return (
        <fieldset className="fgroup">
            <legend>{title}</legend>
            {children}
        </fieldset>
    );
}
