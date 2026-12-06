using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Veloce.Application.DTOs;
using Veloce.Application.Services;

namespace Veloce.Api.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
[Route("api/[controller]")]
[Authorize]
public class ConfigurationsController(ISavedConfigurationService configurations) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<SavedConfigurationDto>>> List(CancellationToken ct)
        => Ok(await configurations.ListAsync(CurrentUserId!.Value, ct));

    [HttpPost]
    public async Task<ActionResult<SavedConfigurationDto>> Create(CreateSavedConfigurationDto dto, CancellationToken ct)
        => StatusCode(StatusCodes.Status201Created,
            await configurations.CreateAsync(CurrentUserId!.Value, dto, ct));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await configurations.DeleteAsync(CurrentUserId!.Value, id, ct);
        return NoContent();
    }
}
