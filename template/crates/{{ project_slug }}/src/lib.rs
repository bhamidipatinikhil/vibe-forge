//! Core logic of the CLI, testable without the process boundary.

use thiserror::Error;

/// Errors returned by the CLI.
#[derive(Debug, Error)]
pub enum Error {
    /// The caller passed something the command cannot use.
    #[error("invalid input: {0}")]
    InvalidInput(String),
}

/// Return a greeting for `name`, or an error when it is blank.
///
/// # Errors
/// [`Error::InvalidInput`] when `name` is empty after trimming.
pub fn greet(name: &str) -> Result<String, Error> {
    let name = name.trim();
    if name.is_empty() {
        return Err(Error::InvalidInput("name is empty".to_owned()));
    }
    Ok(format!("Hello, {name}!"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greets_a_name() {
        assert_eq!(greet("Ferris").unwrap(), "Hello, Ferris!");
    }

    #[test]
    fn trims_and_rejects_blank() {
        assert_eq!(greet("  Ada  ").unwrap(), "Hello, Ada!");
        assert!(matches!(greet("   "), Err(Error::InvalidInput(_))));
    }
}
